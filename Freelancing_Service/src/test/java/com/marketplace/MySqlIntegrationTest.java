package com.marketplace;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@Testcontainers
@SpringBootTest(properties = {
        "spring.jpa.hibernate.ddl-auto=validate",
        "spring.flyway.enabled=true",
        "jwt.secret=test-secret-key-that-is-at-least-32-characters-long-123456",
        "razorpay.webhook-secret=test_webhook_secret_123"
})
@AutoConfigureMockMvc
class MySqlIntegrationTest {

    @Container
    @ServiceConnection
    static MySQLContainer<?> mysql = new MySQLContainer<>("mysql:8.0");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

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
    void flywayValidateAndHiringFlowOnRealMySql() throws Exception {
        String clientToken = registerAndGetToken("MySQL Client", "mysql-client@test.com", "CLIENT");
        String freelancerToken = registerAndGetToken("MySQL Freelancer", "mysql-fl@test.com", "FREELANCER");

        String jobReq = """
                {
                  "title":"MySQL Verified Job",
                  "description":"Testing Flyway and Hibernate validate on real MySQL",
                  "type":"FIXED_PRICE",
                  "budget":500.00,
                  "estimatedDuration":7,
                  "skillsRequired":"Java,MySQL"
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
                "{\"jobId\":%d,\"coverLetter\":\"Experienced Java and MySQL developer ready to deliver on schedule.\",\"proposedPrice\":500.00,\"estimatedDays\":5}",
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
                  "title":"MySQL Contract",
                  "description":"Verify end-to-end persistence on MySQL",
                  "startDate":"2026-12-29T10:00:00",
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

        mockMvc.perform(put("/api/contracts/" + contractId + "/fund-escrow")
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
                .andExpect(jsonPath("$.amountPaidToFreelancer").value(500.0));

        mockMvc.perform(put("/api/contracts/" + contractId + "/complete")
                        .header("Authorization", "Bearer " + clientToken)
                        .param("rating", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        // Verify freelancer ledger history has the milestone release
        mockMvc.perform(get("/api/payments/history")
                        .header("Authorization", "Bearer " + freelancerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].entryType").value("MILESTONE_RELEASE"))
                .andExpect(jsonPath("$[0].amount").value(500.0));

        // Verify filtered job search endpoint works
        mockMvc.perform(get("/api/jobs/search")
                        .param("type", "FIXED_PRICE")
                        .param("minBudget", "100")
                        .param("maxBudget", "1000"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray());

        // Verify forgot-password endpoint
        mockMvc.perform(post("/api/auth/forgot-password")
                        .param("email", "mysql-client@test.com"))
                .andExpect(status().isOk());

        // Verify profile picture upload endpoint
        MockMultipartFile pic = new MockMultipartFile("file", "avatar.png", "image/png", new byte[]{1, 2, 3, 4});
        mockMvc.perform(multipart("/api/profile/picture")
                        .file(pic)
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profilePictureUrl").isNotEmpty());

        // Verify freelancer-job matching endpoint returns scored explanation
        mockMvc.perform(get("/api/jobs/" + jobId + "/recommended-freelancers")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].score").isNumber())
                .andExpect(jsonPath("$[0].explanation").isNotEmpty());
    }
}
