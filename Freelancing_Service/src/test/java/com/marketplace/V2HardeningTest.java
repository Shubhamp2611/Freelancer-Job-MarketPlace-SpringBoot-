package com.marketplace;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.marketplace.auth.AuthService;
import com.marketplace.auth.RefreshTokenRepository;
import com.marketplace.outbox.OutboxEvent;
import com.marketplace.outbox.OutboxEventRepository;
import com.marketplace.security.RateLimitFilter;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:v2hardeningdb;DB_CLOSE_DELAY=-1",
        "spring.datasource.driverClassName=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "spring.flyway.enabled=false",
        "jwt.secret=test-secret-key-that-is-at-least-32-characters-long-123456",
        "rate-limiting.enabled=false"
})
@AutoConfigureMockMvc
class V2HardeningTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private OutboxEventRepository outboxRepository;

    @Test
    void hashedMultiDeviceRotatingRefreshTokensAndOutboxEvents() throws Exception {
        // Register (device 1) — also queues EMAIL_VERIFICATION outbox event
        MvcResult regRes = mockMvc.perform(post("/api/auth/register")
                        .header("X-Request-Id", "req-v22-1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Hardening User","email":"harden@test.com","password":"password123","role":"CLIENT"}
                                """))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Request-Id", "req-v22-1"))
                .andReturn();
        String refresh1 = objectMapper.readTree(regRes.getResponse().getContentAsString()).get("refreshToken").asText();

        // Raw refresh token must NOT exist in DB; SHA-256 hash MUST exist
        assertTrue(refreshTokenRepository.findByToken(refresh1).isEmpty());
        assertTrue(refreshTokenRepository.findByToken(AuthService.sha256Hex(refresh1)).isPresent());

        // Login (device 2) — device 1 token must stay valid
        MvcResult loginRes = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"harden@test.com","password":"password123"}
                                """))
                .andExpect(status().isOk())
                .andExpect(header().exists("X-Request-Id"))
                .andReturn();
        String refresh2 = objectMapper.readTree(loginRes.getResponse().getContentAsString()).get("refreshToken").asText();
        assertNotEquals(refresh1, refresh2);

        // Rotate device 1 token — old token invalidated, new token returned
        MvcResult rotRes = mockMvc.perform(post("/api/auth/refresh-token")
                        .contentType(MediaType.TEXT_PLAIN)
                        .content(refresh1))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode rotJson = objectMapper.readTree(rotRes.getResponse().getContentAsString());
        String refresh1Rotated = rotJson.get("refreshToken").asText();
        assertNotEquals(refresh1, refresh1Rotated);
        assertTrue(refreshTokenRepository.findByToken(AuthService.sha256Hex(refresh1)).isEmpty());
        assertTrue(refreshTokenRepository.findByToken(AuthService.sha256Hex(refresh1Rotated)).isPresent());
        // Device 2 token still works
        assertTrue(refreshTokenRepository.findByToken(AuthService.sha256Hex(refresh2)).isPresent());

        // Reusing old rotated token fails
        mockMvc.perform(post("/api/auth/refresh-token")
                        .contentType(MediaType.TEXT_PLAIN)
                        .content(refresh1))
                .andExpect(status().isBadRequest());

        // Forgot password queues PASSWORD_RESET outbox event
        mockMvc.perform(post("/api/auth/forgot-password")
                        .param("email", "harden@test.com"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").exists());

        List<OutboxEvent> events = outboxRepository.findByRecipientOrderByCreatedAtDesc("harden@test.com");
        assertTrue(events.stream().anyMatch(e -> "EMAIL_VERIFICATION".equals(e.getEventType())));
        assertTrue(events.stream().anyMatch(e -> "PASSWORD_RESET".equals(e.getEventType())));
        assertFalse(events.isEmpty());
    }

    @Test
    void rateLimitFilterReturns429AfterAuthLimit() throws Exception {
        RateLimitFilter filter = new RateLimitFilter(true, 2, 1);

        for (int i = 0; i < 2; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/auth/login");
            req.setRemoteAddr("10.0.0.1");
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, new MockFilterChain());
            assertEquals(200, res.getStatus());
        }

        MockHttpServletRequest blockedReq = new MockHttpServletRequest("POST", "/api/auth/login");
        blockedReq.setRemoteAddr("10.0.0.1");
        MockHttpServletResponse blockedRes = new MockHttpServletResponse();
        filter.doFilter(blockedReq, blockedRes, new MockFilterChain());
        assertEquals(429, blockedRes.getStatus());
        assertTrue(blockedRes.getContentAsString().contains("Too Many Requests"));
    }
}
