package com.ivirral.drive;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ivirral.drive.dto.ApiDtos.LoginRequest;
import com.ivirral.drive.dto.ApiDtos.MissedCallSettingsUpdateRequest;
import com.ivirral.drive.dto.ApiDtos.MissedCallTriggerRequest;
import com.ivirral.drive.repository.MissedCallEventRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MissedCallAutoReplyTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @Autowired MissedCallEventRepository eventRepo;

    @Test
    void webhooksProcessMissedCallsHonestlyWithBookingUrlAndCooldown() throws Exception {
        eventRepo.deleteAll();

        // 1. Public contact endpoint works without authentication
        mockMvc.perform(get("/api/missed-call/public-contact"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.bookingWebsiteUrl").value(containsString("/book")))
            .andExpect(jsonPath("$.autoReplyEnabled").value(true));

        // 2. Generic JSON missed-call webhook records SMS & WhatsApp messages with apology + website URL
        MissedCallTriggerRequest trigger = new MissedCallTriggerRequest(
            "9876543210", "Rohan", "+91 22 4890 2026", "ANDROID_FORWARDER",
            "ext-test-001", "missed", "mahindra-thar-roxx", false
        );
        mockMvc.perform(post("/api/webhooks/missed-call")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(trigger)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.processed").value(true))
            .andExpect(jsonPath("$.event.callerPhone").value("+919876543210"))
            .andExpect(jsonPath("$.event.smsMessage").value(containsString("not able to attend your call")))
            .andExpect(jsonPath("$.event.smsMessage").value(containsString("source=missed_call")))
            .andExpect(jsonPath("$.event.whatsappMessage").value(containsString("Rohan")))
            .andExpect(jsonPath("$.event.whatsappMessage").value(containsString("mahindra-thar-roxx")))
            .andExpect(jsonPath("$.event.smsStatus").value("SKIPPED_UNCONFIGURED"))
            .andExpect(jsonPath("$.event.whatsappStatus").value("SKIPPED_UNCONFIGURED"))
            .andExpect(jsonPath("$.event.whatsappDirectUrl").value(containsString("https://wa.me/919876543210?text=")));

        // 3. Immediate repeat call from same number hits cooldown
        MissedCallTriggerRequest repeat = new MissedCallTriggerRequest(
            "+91 98765 43210", "Rohan", "+91 22 4890 2026", "ANDROID_FORWARDER",
            "ext-test-002", "missed", null, false
        );
        mockMvc.perform(post("/api/webhooks/missed-call")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(repeat)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.processed").value(false))
            .andExpect(jsonPath("$.event.smsStatus").value("SKIPPED_COOLDOWN"))
            .andExpect(jsonPath("$.event.whatsappStatus").value("SKIPPED_COOLDOWN"));

        // 4. Twilio completed call is ignored; no-answer triggers
        mockMvc.perform(post("/api/webhooks/missed-call/twilio")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .param("CallSid", "CA-completed-1")
                .param("From", "+919811112222")
                .param("To", "+912248902026")
                .param("CallStatus", "completed"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.processed").value(false));

        mockMvc.perform(post("/api/webhooks/missed-call/twilio")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .param("CallSid", "CA-noanswer-1")
                .param("From", "+919811112222")
                .param("To", "+912248902026")
                .param("CallStatus", "no-answer"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.processed").value(true))
            .andExpect(jsonPath("$.event.provider").value("TWILIO"));

        // 5. Exotel missed call triggers
        mockMvc.perform(post("/api/webhooks/missed-call/exotel")
                .param("CallSid", "EX-001")
                .param("From", "09822223333")
                .param("To", "02248902026")
                .param("Status", "missed"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.processed").value(true))
            .andExpect(jsonPath("$.event.provider").value("EXOTEL"))
            .andExpect(jsonPath("$.event.callerPhone").value("+919822223333"));
    }

    @Test
    void adminMissedCallSettingsEnforceRbacAndPersistChanges() throws Exception {
        // Anonymous blocked
        mockMvc.perform(get("/api/admin/missed-calls/settings")).andExpect(status().isUnauthorized());

        // Customer blocked
        String custLogin = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new LoginRequest("arjun.mehta@example.in", "Customer@2026"))))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();
        String custToken = objectMapper.readTree(custLogin).get("token").asText();
        mockMvc.perform(get("/api/admin/missed-calls/settings").header("Authorization", "Bearer " + custToken))
            .andExpect(status().isForbidden());

        // Admin allowed to update settings
        String adminLogin = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new LoginRequest("admin@ivirraldrive.in", "Admin@Ivirral2026"))))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();
        String adminToken = objectMapper.readTree(adminLogin).get("token").asText();

        MissedCallSettingsUpdateRequest update = new MissedCallSettingsUpdateRequest(
            true,
            "+91 22 4890 2026",
            "https://booking.ivirraldrive.in/book",
            "Sorry, I was not able to attend your call. Book your ride here: {{bookingUrl}}",
            "Hi{{callerGreeting}}, sorry I was not able to attend the call. Please book your order online: {{bookingUrl}}",
            true,
            true,
            10
        );
        mockMvc.perform(put("/api/admin/missed-calls/settings")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(update)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.bookingWebsiteUrl").value("https://booking.ivirraldrive.in/book"));

        // Restore local default for clean state
        MissedCallSettingsUpdateRequest restore = new MissedCallSettingsUpdateRequest(
            true,
            "+91 22 4890 2026",
            "http://localhost:5173/book",
            "Sorry, I was not able to attend your call. Please check live availability and book your vehicle online here: {{bookingUrl}} — IVIRRAL DRIVE",
            "Hello{{callerGreeting}}, sorry I was not able to attend your call. You can check live vehicle availability, pricing, and book your order directly on our website: {{bookingUrl}} — IVIRRAL DRIVE",
            true,
            true,
            10
        );
        mockMvc.perform(put("/api/admin/missed-calls/settings")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(restore)))
            .andExpect(status().isOk());
    }
}
