package com.marketplace;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.Statement;
import java.util.HexFormat;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.marketplace.payment.RazorpayGateway;

import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@Testcontainers
@SpringBootTest(properties = {
        "spring.jpa.hibernate.ddl-auto=validate",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.PostgreSQLDialect",
        "spring.flyway.enabled=true",
        "jwt.secret=test-secret-key-that-is-at-least-32-characters-long-123456",
        "razorpay.key-id=rzp_test_key",
        "razorpay.key-secret=rzp_test_secret_123456",
        "razorpay.webhook-secret=test_webhook_secret_123"
})
@AutoConfigureMockMvc
class PostgresIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private RazorpayGateway razorpayGateway;

    private static String hmacSha256(String payload, String secret) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return HexFormat.of().formatHex(mac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));
    }

    private String registerAndGetToken(String name, String email, String role) throws Exception {
        String body = String.format(
                "{\"name\":\"%s\",\"email\":\"%s\",\"password\":\"password123\",\"role\":\"%s\"}",
                name, email, role);
        MvcResult res = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
        return json.has("accessToken") ? json.get("accessToken").asText() : json.get("token").asText();
    }

    @Test
    void flywayValidateAndHiringFlowOnEmptyPostgres() throws Exception {
        String clientToken = registerAndGetToken("PG Client", "pg-client@test.com", "CLIENT");
        String freelancerToken = registerAndGetToken("PG Freelancer", "pg-fl@test.com", "FREELANCER");

        String jobReq = """
                {
                  "title":"Postgres Verified Job",
                  "description":"Testing Flyway and Hibernate validate on PostgreSQL",
                  "type":"FIXED_PRICE",
                  "budget":500.00,
                  "estimatedDuration":7,
                  "skillsRequired":"Java,PostgreSQL"
                }
                """;
        MvcResult jobRes = mockMvc.perform(post("/api/jobs")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jobReq))
                .andExpect(status().isOk())
                .andReturn();
        long jobId = objectMapper.readTree(jobRes.getResponse().getContentAsString()).get("id").asLong();

        String proposalReq = String.format(
                "{\"jobId\":%d,\"coverLetter\":\"Experienced Java and PostgreSQL developer ready to deliver on schedule.\",\"proposedPrice\":500.00,\"estimatedDays\":5}",
                jobId);
        MvcResult propRes = mockMvc.perform(post("/api/proposals")
                        .header("Authorization", "Bearer " + freelancerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(proposalReq))
                .andExpect(status().isOk())
                .andReturn();
        long proposalId = objectMapper.readTree(propRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(put("/api/proposals/" + proposalId + "/accept")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACCEPTED"));

        String contractReq = String.format("""
                {
                  "proposalId":%d,
                  "title":"Postgres Contract",
                  "description":"Verify end-to-end persistence on PostgreSQL",
                  "startDate":"2026-12-29T10:00:00",
                  "dueDate":"2027-01-10T10:00:00",
                  "deadline":"2027-01-10T10:00:00"
                }
                """, proposalId);
        MvcResult contractRes = mockMvc.perform(post("/api/contracts")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(contractReq))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.platformFee").value(50.0))
                .andExpect(jsonPath("$.freelancerEarnings").value(450.0))
                .andReturn();
        long contractId = objectMapper.readTree(contractRes.getResponse().getContentAsString()).get("id").asLong();

        MvcResult msRes = mockMvc.perform(get("/api/contracts/" + contractId + "/milestones")
                        .header("Authorization", "Bearer " + freelancerToken))
                .andExpect(status().isOk())
                .andReturn();
        long milestoneId = objectMapper.readTree(msRes.getResponse().getContentAsString()).get(0).get("id").asLong();

        when(razorpayGateway.createOrder(anyLong(), anyString(), anyString())).thenReturn("order_pg_" + contractId);
        MvcResult initRes = mockMvc.perform(post("/api/payments/escrow/" + contractId)
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andReturn();
        String orderId = objectMapper.readTree(initRes.getResponse().getContentAsString()).get("orderId").asText();

        String webhookPayload = String.format(
                "{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"pay_pg_%d\",\"order_id\":\"%s\",\"amount\":50000,\"currency\":\"INR\",\"status\":\"captured\"}}}}",
                contractId, orderId);
        mockMvc.perform(post("/api/payments/webhook/razorpay")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Razorpay-Signature", hmacSha256(webhookPayload, "test_webhook_secret_123"))
                        .content(webhookPayload))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/contracts/" + contractId)
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.escrowFunded").value(true));

        mockMvc.perform(put("/api/contracts/milestones/" + milestoneId + "/submit")
                        .header("Authorization", "Bearer " + freelancerToken)
                        .param("deliverables", "Delivered"))
                .andExpect(status().isOk());

        mockMvc.perform(put("/api/contracts/milestones/" + milestoneId + "/approve")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amountPaidToFreelancer").value(450.0));

        mockMvc.perform(put("/api/contracts/" + contractId + "/complete")
                        .header("Authorization", "Bearer " + clientToken)
                        .param("rating", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        mockMvc.perform(get("/api/payments/history")
                        .header("Authorization", "Bearer " + freelancerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].entryType").value("MILESTONE_RELEASE"))
                .andExpect(jsonPath("$[0].amount").value(450.0));

        mockMvc.perform(get("/api/jobs/search")
                        .param("type", "FIXED_PRICE")
                        .param("minBudget", "100")
                        .param("maxBudget", "1000"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray());

        mockMvc.perform(post("/api/auth/forgot-password")
                        .param("email", "pg-client@test.com"))
                .andExpect(status().isOk());

        MockMultipartFile pic = new MockMultipartFile(
                "file", "avatar.png", "image/png",
                new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A});
        mockMvc.perform(multipart("/api/profile/picture")
                        .file(pic)
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profilePictureUrl").isNotEmpty());

        mockMvc.perform(get("/api/jobs/" + jobId + "/recommended-freelancers")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].score").isNumber())
                .andExpect(jsonPath("$[0].explanation").isNotEmpty());
    }

    @Test
    void flywayBaselineOnExistingRenderSchemaCopy() throws Exception {
        try (PostgreSQLContainer<?> existingPg = new PostgreSQLContainer<>("postgres:16-alpine")) {
            existingPg.start();
            // Simulate a pre-existing Render schema (V1 tables already present without flyway_schema_history)
            try (Connection conn = DriverManager.getConnection(
                    existingPg.getJdbcUrl(), existingPg.getUsername(), existingPg.getPassword());
                 Statement st = conn.createStatement()) {
                st.execute("""
                    CREATE TABLE users (
                        id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                        name VARCHAR(255) NOT NULL,
                        email VARCHAR(255) NOT NULL UNIQUE,
                        password VARCHAR(255) NOT NULL,
                        role VARCHAR(255) NOT NULL,
                        created_at TIMESTAMP(6)
                    );
                    CREATE TABLE jobs (id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY);
                    CREATE TABLE proposals (
                        id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                        job_id BIGINT,
                        status VARCHAR(255)
                    );
                    CREATE TABLE contracts (id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY);
                    CREATE TABLE milestones (id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY);
                """);
            }

            Flyway flyway = Flyway.configure()
                    .dataSource(existingPg.getJdbcUrl(), existingPg.getUsername(), existingPg.getPassword())
                    .baselineOnMigrate(true)
                    .locations("classpath:db/migration")
                    .load();
            var result = flyway.migrate();
            // V1 is baselined (skipped); V2, V3, V4, V5 are applied cleanly
            assertEquals("5", result.targetSchemaVersion);
        }
    }
}
