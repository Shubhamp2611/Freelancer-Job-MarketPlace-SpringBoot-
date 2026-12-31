package com.marketplace;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;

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

import com.fasterxml.jackson.databind.ObjectMapper;
import com.marketplace.payment.PaymentService;
import com.marketplace.security.JwtUtil;
import com.marketplace.security.RateLimitFilter;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:secfixesdb;DB_CLOSE_DELAY=-1",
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
class SecurityAuditFixesTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private PaymentService paymentService;

    @Autowired
    private JwtUtil jwtUtil;

    private String registerAndGetToken(String name, String email, String role) throws Exception {
        String body = String.format(
                "{\"name\":\"%s\",\"email\":\"%s\",\"password\":\"password123\",\"role\":\"%s\"}",
                name, email, role);
        MvcResult res = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("accessToken").asText();
    }

    @Test
    void searchClampsPageSizeAndIgnoresInvalidSortBy() throws Exception {
        mockMvc.perform(get("/api/jobs/search")
                        .param("size", "999999")
                        .param("sortBy", "nonExistentField"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.size").value(50));
    }

    @Test
    void recommendFreelancersBlocksNonOwnerClient() throws Exception {
        String ownerToken = registerAndGetToken("Owner Client", "owner-sec@test.com", "CLIENT");
        String otherClientToken = registerAndGetToken("Other Client", "other-sec@test.com", "CLIENT");

        MvcResult jobRes = mockMvc.perform(post("/api/jobs")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Private Match Job","description":"Only owner can view matches","type":"FIXED_PRICE","budget":500.00,"estimatedDuration":7}
                                """))
                .andExpect(status().isOk())
                .andReturn();
        long jobId = objectMapper.readTree(jobRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(get("/api/jobs/" + jobId + "/recommended-freelancers")
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/jobs/" + jobId + "/recommended-freelancers")
                        .header("Authorization", "Bearer " + otherClientToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void loginReturnsSameGenericMessageForUnknownEmailAndWrongPassword() throws Exception {
        registerAndGetToken("Enum User", "enum-sec@test.com", "CLIENT");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"missing-sec@test.com\",\"password\":\"password123\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Invalid email or password"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"enum-sec@test.com\",\"password\":\"wrongpass123\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Invalid email or password"));
    }

    @Test
    void withdrawRejectsMoreThanTwoDecimalPlaces() {
        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> paymentService.withdraw(1L, null, new BigDecimal("10.001"), "scale-key"));
        assertTrue(ex.getMessage().contains("2 decimal places"));
    }

    @Test
    void rateLimitIgnoresSpoofedForwardedForByDefault() throws Exception {
        RateLimitFilter filter = new RateLimitFilter(true, 1, 1, false);

        MockHttpServletRequest req1 = new MockHttpServletRequest("POST", "/api/auth/login");
        req1.setRemoteAddr("10.0.0.9");
        req1.addHeader("X-Forwarded-For", "1.1.1.1");
        MockHttpServletResponse res1 = new MockHttpServletResponse();
        filter.doFilter(req1, res1, new MockFilterChain());
        assertEquals(200, res1.getStatus());

        MockHttpServletRequest req2 = new MockHttpServletRequest("POST", "/api/auth/login");
        req2.setRemoteAddr("10.0.0.9");
        req2.addHeader("X-Forwarded-For", "2.2.2.2");
        MockHttpServletResponse res2 = new MockHttpServletResponse();
        filter.doFilter(req2, res2, new MockFilterChain());
        assertEquals(429, res2.getStatus());
    }

    @Test
    void deletedUserJwtDoesNotCause500() throws Exception {
        String ghostJwt = jwtUtil.generateToken("deleted-ghost@test.com");
        mockMvc.perform(get("/api/profile/me")
                        .header("Authorization", "Bearer " + ghostJwt))
                .andExpect(status().isForbidden());
    }
}
