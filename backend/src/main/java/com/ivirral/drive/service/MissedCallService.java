package com.ivirral.drive.service;

import com.ivirral.drive.dto.ApiDtos.*;
import com.ivirral.drive.exception.ApiException;
import com.ivirral.drive.model.MissedCallEvent;
import com.ivirral.drive.model.MissedCallSettings;
import com.ivirral.drive.model.NotificationLog;
import com.ivirral.drive.repository.MissedCallEventRepository;
import com.ivirral.drive.repository.MissedCallSettingsRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class MissedCallService {

    private static final long SETTINGS_ID = 1L;
    private static final Set<String> MISSED_STATUSES = Set.of(
        "missed", "no-answer", "no_answer", "busy", "canceled", "cancelled",
        "failed", "unanswered", "ring-timeout", "ring_timeout", "not-answered"
    );
    private static final Set<String> NON_TRIGGERED_SMS_STATUSES = Set.of(
        "SKIPPED_COOLDOWN", "SKIPPED_DISABLED"
    );

    private static final String DEFAULT_SMS_TEMPLATE =
        "Sorry, I was not able to attend your call. Please check live availability and book your vehicle online here: {{bookingUrl}} — IVIRRAL DRIVE";
    private static final String DEFAULT_WA_TEMPLATE =
        "Hello{{callerGreeting}}, sorry I was not able to attend your call. You can check live vehicle availability, pricing, and book your order directly on our website: {{bookingUrl}} — IVIRRAL DRIVE";

    private final MissedCallSettingsRepository settingsRepo;
    private final MissedCallEventRepository eventRepo;
    private final NotificationService notificationService;
    private final String webhookSecret;
    private final String defaultWebsiteUrl;
    private final String defaultBusinessPhone;

    public MissedCallService(
            MissedCallSettingsRepository settingsRepo,
            MissedCallEventRepository eventRepo,
            NotificationService notificationService,
            @Value("${app.missed-call.webhook-secret:}") String webhookSecret,
            @Value("${app.missed-call.public-website-url:http://localhost:5173/book}") String defaultWebsiteUrl,
            @Value("${app.missed-call.business-phone:+91 22 4890 2026}") String defaultBusinessPhone) {
        this.settingsRepo = settingsRepo;
        this.eventRepo = eventRepo;
        this.notificationService = notificationService;
        this.webhookSecret = webhookSecret;
        this.defaultWebsiteUrl = defaultWebsiteUrl;
        this.defaultBusinessPhone = defaultBusinessPhone;
    }

    public boolean isWebhookSecretConfigured() {
        return webhookSecret != null && !webhookSecret.isBlank();
    }

    public void verifyWebhookSecret(String providedSecret) {
        if (!isWebhookSecretConfigured()) return;
        String candidate = providedSecret == null ? "" : providedSecret.trim();
        boolean ok = MessageDigest.isEqual(
            webhookSecret.getBytes(StandardCharsets.UTF_8),
            candidate.getBytes(StandardCharsets.UTF_8)
        );
        if (!ok) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_WEBHOOK_SECRET", "Invalid webhook secret.");
        }
    }

    public boolean isMissedCallStatus(String callStatus) {
        if (callStatus == null || callStatus.isBlank()) return true;
        return MISSED_STATUSES.contains(callStatus.trim().toLowerCase(Locale.ROOT));
    }

    @Transactional(readOnly = true)
    public PublicContactDto getPublicContact() {
        MissedCallSettings s = getOrCreateSettingsReadOnly();
        return new PublicContactDto(s.getClientBusinessPhone(), s.getBookingWebsiteUrl(), s.isEnabled());
    }

    @Transactional
    public MissedCallSettingsDto getSettings() {
        return toSettingsDto(getOrCreateSettings());
    }

    @Transactional
    public MissedCallSettingsDto updateSettings(MissedCallSettingsUpdateRequest req) {
        String url = req.bookingWebsiteUrl().trim();
        if (!url.startsWith("http://") && !url.startsWith("https://")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_URL",
                "Booking website URL must start with http:// or https://");
        }
        MissedCallSettings s = getOrCreateSettings();
        s.setEnabled(req.enabled());
        s.setClientBusinessPhone(req.clientBusinessPhone().trim());
        s.setBookingWebsiteUrl(url);
        s.setSmsTemplate(req.smsTemplate().trim());
        s.setWhatsappTemplate(req.whatsappTemplate().trim());
        s.setSendSms(req.sendSms());
        s.setSendWhatsapp(req.sendWhatsapp());
        s.setCooldownMinutes(req.cooldownMinutes());
        return toSettingsDto(settingsRepo.save(s));
    }

    @Transactional(readOnly = true)
    public List<MissedCallEventDto> getRecentEvents() {
        return eventRepo.findTop50ByOrderByCreatedAtDesc().stream()
            .map(this::toEventDto)
            .toList();
    }

    @Transactional
    public MissedCallWebhookResponse handleMissedCall(MissedCallTriggerRequest req, boolean bypassCooldown) {
        if (req.callerPhone() == null || req.callerPhone().replaceAll("[^0-9]", "").length() < 8) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PHONE",
                "Caller phone number must contain at least 8 digits.");
        }

        String callStatus = (req.callStatus() == null || req.callStatus().isBlank())
            ? "missed" : req.callStatus().trim().toLowerCase(Locale.ROOT);

        if (!isMissedCallStatus(callStatus)) {
            return new MissedCallWebhookResponse(
                false,
                "Call status '" + callStatus + "' is not a missed call; no auto-reply dispatched.",
                null
            );
        }

        String callerE164 = NotificationService.normalizePhoneE164(req.callerPhone());
        String extId = (req.externalCallId() == null || req.externalCallId().isBlank())
            ? null : req.externalCallId().trim();

        if (extId != null) {
            var existing = eventRepo.findByExternalCallId(extId);
            if (existing.isPresent()) {
                return new MissedCallWebhookResponse(
                    false,
                    "Duplicate webhook ignored (externalCallId already processed).",
                    toEventDto(existing.get())
                );
            }
        }

        MissedCallSettings settings = getOrCreateSettings();
        String bookingUrl = buildBookingUrl(settings.getBookingWebsiteUrl(), req.targetVehicleSlug());
        String smsBody = renderTemplate(settings.getSmsTemplate(), bookingUrl, req.callerName());
        String waBody = renderTemplate(settings.getWhatsappTemplate(), bookingUrl, req.callerName());

        MissedCallEvent event = new MissedCallEvent();
        event.setCallerPhone(callerE164);
        event.setCallerName(req.callerName() == null || req.callerName().isBlank() ? null : req.callerName().trim());
        event.setReceiverPhone(req.receiverPhone() == null || req.receiverPhone().isBlank()
            ? settings.getClientBusinessPhone() : req.receiverPhone().trim());
        event.setProvider(req.provider() == null || req.provider().isBlank()
            ? "GENERIC_WEBHOOK" : req.provider().trim().toUpperCase(Locale.ROOT));
        event.setExternalCallId(extId);
        event.setCallStatus(callStatus);
        event.setBookingUrlSent(bookingUrl);
        event.setSmsMessage(smsBody);
        event.setWhatsappMessage(waBody);

        if (!settings.isEnabled()) {
            event.setSmsStatus("SKIPPED_DISABLED");
            event.setWhatsappStatus("SKIPPED_DISABLED");
            event.setSmsProviderResponse("Missed-call auto-reply is currently disabled in Admin settings.");
            event.setWhatsappProviderResponse("Missed-call auto-reply is currently disabled in Admin settings.");
            MissedCallEvent saved = eventRepo.save(event);
            return new MissedCallWebhookResponse(false, "Auto-reply is disabled in settings.", toEventDto(saved));
        }

        if (!bypassCooldown && settings.getCooldownMinutes() != null && settings.getCooldownMinutes() > 0) {
            Instant cutoff = Instant.now().minus(Duration.ofMinutes(settings.getCooldownMinutes()));
            boolean recentExists = eventRepo.existsByCallerPhoneAndCreatedAtAfterAndSmsStatusNotIn(
                callerE164, cutoff, NON_TRIGGERED_SMS_STATUSES);
            if (recentExists) {
                event.setSmsStatus("SKIPPED_COOLDOWN");
                event.setWhatsappStatus("SKIPPED_COOLDOWN");
                event.setSmsProviderResponse("Skipped duplicate reply within " + settings.getCooldownMinutes() + " minute cooldown.");
                event.setWhatsappProviderResponse("Skipped duplicate reply within " + settings.getCooldownMinutes() + " minute cooldown.");
                MissedCallEvent saved = eventRepo.save(event);
                return new MissedCallWebhookResponse(
                    false,
                    "Skipped duplicate missed-call reply within " + settings.getCooldownMinutes() + "-minute cooldown.",
                    toEventDto(saved)
                );
            }
        }

        if (settings.isSendSms()) {
            NotificationLog smsLog = notificationService.sendDirectSms(callerE164, "Missed-Call SMS", smsBody);
            event.setSmsStatus(smsLog.getStatus().name());
            event.setSmsProviderResponse(smsLog.getProviderResponse());
        } else {
            event.setSmsStatus("SKIPPED_DISABLED");
            event.setSmsProviderResponse("Normal SMS channel disabled in Admin settings.");
        }

        if (settings.isSendWhatsapp()) {
            NotificationLog waLog = notificationService.sendDirectWhatsapp(callerE164, "Missed-Call WhatsApp", waBody);
            event.setWhatsappStatus(waLog.getStatus().name());
            event.setWhatsappProviderResponse(waLog.getProviderResponse());
        } else {
            event.setWhatsappStatus("SKIPPED_DISABLED");
            event.setWhatsappProviderResponse("WhatsApp channel disabled in Admin settings.");
        }

        MissedCallEvent saved = eventRepo.save(event);
        return new MissedCallWebhookResponse(
            true,
            "Missed-call auto-reply processed for " + callerE164 + ".",
            toEventDto(saved)
        );
    }

    private MissedCallSettings getOrCreateSettingsReadOnly() {
        return settingsRepo.findById(SETTINGS_ID).orElseGet(this::buildDefaultSettings);
    }

    private MissedCallSettings getOrCreateSettings() {
        return settingsRepo.findById(SETTINGS_ID).orElseGet(() -> settingsRepo.save(buildDefaultSettings()));
    }

    private MissedCallSettings buildDefaultSettings() {
        MissedCallSettings s = new MissedCallSettings();
        s.setId(SETTINGS_ID);
        s.setEnabled(true);
        s.setClientBusinessPhone(defaultBusinessPhone);
        s.setBookingWebsiteUrl(defaultWebsiteUrl);
        s.setSmsTemplate(DEFAULT_SMS_TEMPLATE);
        s.setWhatsappTemplate(DEFAULT_WA_TEMPLATE);
        s.setSendSms(true);
        s.setSendWhatsapp(true);
        s.setCooldownMinutes(10);
        return s;
    }

    private String buildBookingUrl(String baseUrl, String targetVehicleSlug) {
        String sep = baseUrl.contains("?") ? "&" : "?";
        String url = baseUrl + sep + "source=missed_call";
        if (targetVehicleSlug != null && !targetVehicleSlug.isBlank()) {
            url += "&vehicle=" + URLEncoder.encode(targetVehicleSlug.trim(), StandardCharsets.UTF_8);
        }
        return url;
    }

    private String renderTemplate(String template, String bookingUrl, String callerName) {
        String greeting = (callerName != null && !callerName.isBlank()) ? " " + callerName.trim() : "";
        return template
            .replace("{{bookingUrl}}", bookingUrl)
            .replace("{{callerGreeting}}", greeting)
            .replace("{{callerName}}", callerName == null || callerName.isBlank() ? "there" : callerName.trim());
    }

    private MissedCallSettingsDto toSettingsDto(MissedCallSettings s) {
        return new MissedCallSettingsDto(
            s.isEnabled(),
            s.getClientBusinessPhone(),
            s.getBookingWebsiteUrl(),
            s.getSmsTemplate(),
            s.getWhatsappTemplate(),
            s.isSendSms(),
            s.isSendWhatsapp(),
            s.getCooldownMinutes(),
            isWebhookSecretConfigured(),
            notificationService.isSmsConfigured(),
            notificationService.isWhatsappConfigured(),
            s.getUpdatedAt()
        );
    }

    private MissedCallEventDto toEventDto(MissedCallEvent e) {
        String digits = NotificationService.normalizePhoneDigits(e.getCallerPhone());
        String encodedWa = URLEncoder.encode(
            e.getWhatsappMessage() == null ? "" : e.getWhatsappMessage(), StandardCharsets.UTF_8)
            .replace("+", "%20");
        String encodedSms = URLEncoder.encode(
            e.getSmsMessage() == null ? "" : e.getSmsMessage(), StandardCharsets.UTF_8)
            .replace("+", "%20");
        String waDirect = "https://wa.me/" + digits + "?text=" + encodedWa;
        String smsDirect = "sms:" + e.getCallerPhone() + "?body=" + encodedSms;

        return new MissedCallEventDto(
            e.getId(),
            e.getCallerPhone(),
            e.getCallerName(),
            e.getReceiverPhone(),
            e.getProvider(),
            e.getExternalCallId(),
            e.getCallStatus(),
            e.getBookingUrlSent(),
            e.getSmsMessage(),
            e.getWhatsappMessage(),
            e.getSmsStatus(),
            e.getWhatsappStatus(),
            e.getSmsProviderResponse(),
            e.getWhatsappProviderResponse(),
            waDirect,
            smsDirect,
            e.getCreatedAt()
        );
    }
}
