package com.ivirral.drive;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ivirral.drive.dto.ApiDtos.LoginRequest;
import com.ivirral.drive.dto.ApiDtos.RegisterRequest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthAndAdminRbacTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;

    @Test
    void publicShowroomReturnsTharAndInnovaAndTenFleetVehicles() throws Exception {
        mockMvc.perform(get("/api/vehicles/showroom"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(2))
            .andExpect(jsonPath("$[0].slug").value("mahindra-thar-roxx"))
            .andExpect(jsonPath("$[1].slug").value("toyota-innova-crysta"));

        mockMvc.perform(get("/api/vehicles"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(10));
    }

    @Test
    void enforcesStrictJwtRbacBetweenCustomerAndAdmin() throws Exception {
        // Anonymous blocked on admin & bookings
        mockMvc.perform(get("/api/admin/analytics")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/bookings/my")).andExpect(status().isUnauthorized());

        // Register a fresh customer
        String email = "rbac-" + UUID.randomUUID().toString().substring(0, 8) + "@example.in";
        String custResp = mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new RegisterRequest(
                    "Riya Sharma", email, "+91 98111 22233", "StrongPass@123", "DL01-2022-998811", "New Delhi"
                ))))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.user.role").value("CUSTOMER"))
            .andReturn().getResponse().getContentAsString();
        String custToken = objectMapper.readTree(custResp).get("token").asText();

        // Customer allowed on /api/auth/me and forbidden on /api/admin/**
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + custToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.email").value(email));
        mockMvc.perform(get("/api/admin/analytics").header("Authorization", "Bearer " + custToken))
            .andExpect(status().isForbidden());

        // Admin login allowed on /api/admin/analytics & integrations
        String adminResp = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new LoginRequest("admin@ivirraldrive.in", "Admin@Ivirral2026"))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.user.role").value("ADMIN"))
            .andReturn().getResponse().getContentAsString();
        String adminToken = objectMapper.readTree(adminResp).get("token").asText();

        mockMvc.perform(get("/api/admin/analytics").header("Authorization", "Bearer " + adminToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalVehicles").value(10));
    }
}
