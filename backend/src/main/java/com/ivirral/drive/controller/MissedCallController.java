package com.ivirral.drive.controller;

import com.ivirral.drive.dto.ApiDtos.*;
import com.ivirral.drive.service.MissedCallService;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
public class MissedCallController {

    private final MissedCallService missedCallService;

    public MissedCallController(MissedCallService missedCallService) {
        this.missedCallService = missedCallService;
    }

    @GetMapping("/api/missed-call/public-contact")
    public PublicContactDto publicContact() {
        return missedCallService.getPublicContact();
    }

    /**
     * Generic JSON webhook for Android forwarders (MacroDroid / Tasker / Automate),
     * cloud IVR providers, or custom telephony bridges.
     */
    @PostMapping("/api/webhooks/missed-call")
    public MissedCallWebhookResponse genericWebhook(
            @RequestHeader(value = "X-Webhook-Secret", required = false) String headerSecret,
            @RequestParam(value = "secret", required = false) String querySecret,
            @Valid @RequestBody MissedCallTriggerRequest request) {
        missedCallService.verifyWebhookSecret(headerSecret != null ? headerSecret : querySecret);
        return missedCallService.handleMissedCall(request, false);
    }

    /**
     * Twilio Voice StatusCallback webhook (application/x-www-form-urlencoded).
     */
    @PostMapping(value = "/api/webhooks/missed-call/twilio", consumes = MediaType.APPLICATION_FORM_URLENCODED_VALUE)
    public MissedCallWebhookResponse twilioWebhook(
            @RequestHeader(value = "X-Webhook-Secret", required = false) String headerSecret,
            @RequestParam(value = "secret", required = false) String querySecret,
            @RequestParam Map<String, String> params) {
        missedCallService.verifyWebhookSecret(headerSecret != null ? headerSecret : querySecret);
        String from = params.getOrDefault("From", "");
        String to = params.getOrDefault("To", "");
        String callSid = params.getOrDefault("CallSid", "");
        String status = params.getOrDefault("CallStatus", "no-answer");

        MissedCallTriggerRequest req = new MissedCallTriggerRequest(
            from, null, to, "TWILIO", callSid, status, null, false
        );
        return missedCallService.handleMissedCall(req, false);
    }

    /**
     * Exotel missed-call / passthru webhook (supports form-encoded or query parameters).
     */
    @PostMapping("/api/webhooks/missed-call/exotel")
    public MissedCallWebhookResponse exotelWebhook(
            @RequestHeader(value = "X-Webhook-Secret", required = false) String headerSecret,
            @RequestParam(value = "secret", required = false) String querySecret,
            @RequestParam Map<String, String> params) {
        missedCallService.verifyWebhookSecret(headerSecret != null ? headerSecret : querySecret);
        String from = firstNonBlank(params.get("From"), params.get("CallFrom"), params.get("caller_number"));
        String to = firstNonBlank(params.get("To"), params.get("CallTo"), params.get("virtual_number"));
        String callSid = firstNonBlank(params.get("CallSid"), params.get("call_id"));
        String status = firstNonBlank(params.get("DialCallStatus"), params.get("Status"), "missed");

        MissedCallTriggerRequest req = new MissedCallTriggerRequest(
            from, null, to, "EXOTEL", callSid, status, null, false
        );
        return missedCallService.handleMissedCall(req, false);
    }

    private String firstNonBlank(String... values) {
        for (String v : values) {
            if (v != null && !v.isBlank()) return v.trim();
        }
        return "";
    }
}
