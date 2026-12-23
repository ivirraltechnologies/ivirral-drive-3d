package com.ivirral.drive.service;

import com.ivirral.drive.model.Booking;
import com.ivirral.drive.model.NotificationLog;
import com.ivirral.drive.model.enums.NotificationChannel;
import com.ivirral.drive.model.enums.NotificationStatus;
import com.ivirral.drive.repository.NotificationLogRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Map;

@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final NotificationLogRepository logRepository;
    private final JavaMailSender mailSender;
    private final String mailHost;
    private final String mailFrom;
    private final String whatsappApiUrl;
    private final String whatsappPhoneId;
    private final String whatsappToken;
    private final String twilioSid;
    private final String twilioToken;
    private final String twilioFrom;
    private final RestClient restClient;

    public NotificationService(
            NotificationLogRepository logRepository,
            @Autowired(required = false) JavaMailSender mailSender,
            @Value("${app.notifications.mail-host:}") String mailHost,
            @Value("${app.notifications.mail-from:concierge@ivirraldrive.in}") String mailFrom,
            @Value("${app.notifications.whatsapp.api-url:https://graph.facebook.com/v21.0}") String whatsappApiUrl,
            @Value("${app.notifications.whatsapp.phone-number-id:}") String whatsappPhoneId,
            @Value("${app.notifications.whatsapp.access-token:}") String whatsappToken,
            @Value("${app.notifications.twilio.account-sid:}") String twilioSid,
            @Value("${app.notifications.twilio.auth-token:}") String twilioToken,
            @Value("${app.notifications.twilio.from-number:}") String twilioFrom) {
        this.logRepository = logRepository;
        this.mailSender = mailSender;
        this.mailHost = mailHost;
        this.mailFrom = mailFrom;
        this.whatsappApiUrl = whatsappApiUrl;
        this.whatsappPhoneId = whatsappPhoneId;
        this.whatsappToken = whatsappToken;
        this.twilioSid = twilioSid;
        this.twilioToken = twilioToken;
        this.twilioFrom = twilioFrom;
        this.restClient = RestClient.create();
    }

    public boolean isEmailConfigured() {
        return mailSender != null && hasText(mailHost);
    }

    public boolean isWhatsappConfigured() {
        return hasText(whatsappPhoneId) && hasText(whatsappToken);
    }

    public boolean isSmsConfigured() {
        return hasText(twilioSid) && hasText(twilioToken) && hasText(twilioFrom);
    }

    public void notifyBookingEvent(Booking booking, String eventTitle, String messageBody) {
        sendEmail(booking, eventTitle, messageBody);
        sendWhatsappInternal(booking, booking.getUser(), booking.getCustomerPhone(), "WhatsApp Alert", eventTitle + "\n" + messageBody);
        sendSmsInternal(booking, booking.getUser(), booking.getCustomerPhone(), "SMS Alert", eventTitle + " — " + messageBody);
    }

    public NotificationLog sendDirectWhatsapp(String recipientPhone, String subject, String body) {
        return sendWhatsappInternal(null, null, recipientPhone, subject, body);
    }

    public NotificationLog sendDirectSms(String recipientPhone, String subject, String body) {
        return sendSmsInternal(null, null, recipientPhone, subject, body);
    }

    private void sendEmail(Booking booking, String subject, String body) {
        NotificationLog entry = new NotificationLog();
        entry.setBooking(booking);
        entry.setUser(booking.getUser());
        entry.setChannel(NotificationChannel.EMAIL);
        entry.setRecipient(booking.getCustomerEmail());
        entry.setSubject(subject);
        entry.setMessagePreview(truncate(body, 600));

        if (!isEmailConfigured()) {
            entry.setStatus(NotificationStatus.SKIPPED_UNCONFIGURED);
            entry.setProviderResponse("SMTP credentials not configured (set MAIL_HOST, MAIL_USERNAME, MAIL_PASSWORD).");
            logRepository.save(entry);
            return;
        }

        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(mailFrom);
            msg.setTo(booking.getCustomerEmail());
            msg.setSubject(subject);
            msg.setText(body);
            mailSender.send(msg);
            entry.setStatus(NotificationStatus.SENT);
            entry.setProviderResponse("Dispatched via SMTP host " + mailHost);
        } catch (Exception ex) {
            log.warn("SMTP send failed for {}: {}", booking.getBookingReference(), ex.getMessage());
            entry.setStatus(NotificationStatus.FAILED);
            entry.setProviderResponse(truncate(ex.getMessage(), 450));
        }
        logRepository.save(entry);
    }

    public static String normalizePhoneE164(String rawPhone) {
        if (rawPhone == null) return "";
        String cleaned = rawPhone.replaceAll("[^0-9+]", "");
        String digits = cleaned.replaceAll("[^0-9]", "");
        if (cleaned.startsWith("+")) {
            return "+" + digits;
        }
        if (digits.length() == 10) {
            return "+91" + digits;
        }
        if (digits.length() == 11 && digits.startsWith("0")) {
            return "+91" + digits.substring(1);
        }
        if (digits.length() == 12 && digits.startsWith("91")) {
            return "+" + digits;
        }
        return "+" + digits;
    }

    public static String normalizePhoneDigits(String rawPhone) {
        return normalizePhoneE164(rawPhone).replaceAll("[^0-9]", "");
    }

    private NotificationLog sendWhatsappInternal(
            Booking booking, com.ivirral.drive.model.User user, String rawPhone, String subject, String body) {
        String normalized = normalizePhoneE164(rawPhone);
        NotificationLog entry = new NotificationLog();
        entry.setBooking(booking);
        entry.setUser(user);
        entry.setChannel(NotificationChannel.WHATSAPP);
        entry.setRecipient(normalized);
        entry.setSubject(subject);
        entry.setMessagePreview(truncate(body, 600));

        if (!isWhatsappConfigured()) {
            entry.setStatus(NotificationStatus.SKIPPED_UNCONFIGURED);
            entry.setProviderResponse("Meta WhatsApp Cloud API not configured (set WHATSAPP_PHONE_NUMBER_ID & WHATSAPP_ACCESS_TOKEN).");
            return logRepository.save(entry);
        }

        try {
            String digits = normalizePhoneDigits(rawPhone);
            String url = whatsappApiUrl + "/" + whatsappPhoneId + "/messages";
            Map<String, Object> payload = Map.of(
                "messaging_product", "whatsapp",
                "to", digits,
                "type", "text",
                "text", Map.of("body", body)
            );
            String resp = restClient.post()
                .uri(url)
                .header("Authorization", "Bearer " + whatsappToken)
                .contentType(MediaType.APPLICATION_JSON)
                .body(payload)
                .retrieve()
                .body(String.class);
            entry.setStatus(NotificationStatus.SENT);
            entry.setProviderResponse(truncate(resp, 450));
        } catch (Exception ex) {
            log.warn("WhatsApp send failed for {}: {}", normalized, ex.getMessage());
            entry.setStatus(NotificationStatus.FAILED);
            entry.setProviderResponse(truncate(ex.getMessage(), 450));
        }
        return logRepository.save(entry);
    }

    private NotificationLog sendSmsInternal(
            Booking booking, com.ivirral.drive.model.User user, String rawPhone, String subject, String body) {
        String normalized = normalizePhoneE164(rawPhone);
        NotificationLog entry = new NotificationLog();
        entry.setBooking(booking);
        entry.setUser(user);
        entry.setChannel(NotificationChannel.SMS);
        entry.setRecipient(normalized);
        entry.setSubject(subject);
        entry.setMessagePreview(truncate(body, 320));

        if (!isSmsConfigured()) {
            entry.setStatus(NotificationStatus.SKIPPED_UNCONFIGURED);
            entry.setProviderResponse("Twilio SMS not configured (set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER).");
            return logRepository.save(entry);
        }

        try {
            String url = "https://api.twilio.com/2010-04-01/Accounts/" + twilioSid + "/Messages.json";
            String auth = Base64.getEncoder().encodeToString((twilioSid + ":" + twilioToken).getBytes(StandardCharsets.UTF_8));
            MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
            form.add("To", normalized);
            form.add("From", twilioFrom);
            form.add("Body", truncate(body, 1500));

            String resp = restClient.post()
                .uri(url)
                .header("Authorization", "Basic " + auth)
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form)
                .retrieve()
                .body(String.class);
            entry.setStatus(NotificationStatus.SENT);
            entry.setProviderResponse(truncate(resp, 450));
        } catch (Exception ex) {
            log.warn("SMS send failed for {}: {}", normalized, ex.getMessage());
            entry.setStatus(NotificationStatus.FAILED);
            entry.setProviderResponse(truncate(ex.getMessage(), 450));
        }
        return logRepository.save(entry);
    }

    private boolean hasText(String s) {
        return s != null && !s.isBlank();
    }

    private String truncate(String s, int max) {
        if (s == null) return "";
        return s.length() <= max ? s : s.substring(0, max - 3) + "...";
    }
}
