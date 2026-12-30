package com.marketplace;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.util.HexFormat;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.marketplace.payment.RazorpayGateway;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import com.marketplace.payment.LedgerEntry;
import com.marketplace.payment.LedgerEntryRepository;
import com.marketplace.payment.LedgerEntryType;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:hiringflowdb;DB_CLOSE_DELAY=-1;NON_KEYWORDS=USER",
        "spring.datasource.driverClassName=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "spring.flyway.enabled=false",
        "jwt.secret=test-secret-key-that-is-at-least-32-characters-long-123456",
        "razorpay.key-id=rzp_test_key",
        "razorpay.key-secret=rzp_test_secret_123456",
        "razorpay.webhook-secret=test_webhook_secret_123"
})
@AutoConfigureMockMvc
class HiringFlowAndSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private LedgerEntryRepository ledgerRepository;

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
    void endToEndHiringFlowAndIdorProtection() throws Exception {
        String clientAToken = registerAndGetToken("Client A", "clienta@test.com", "CLIENT");
        String clientBToken = registerAndGetToken("Client B", "clientb@test.com", "CLIENT");
        String freelancerToken = registerAndGetToken("Freelancer F", "freelancerf@test.com", "FREELANCER");

        // 1. Client A posts a job
        String jobReq = """
                {
                  "title":"Build REST API",
                  "description":"Spring Boot API with tests",
                  "type":"FIXED_PRICE",
                  "budget":1000.00,
                  "estimatedDuration":14,
                  "skillsRequired":"Java,Spring Boot"
                }
                """;
        MvcResult jobRes = mockMvc.perform(post("/api/jobs")
                        .header("Authorization", "Bearer " + clientAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jobReq))
                .andExpect(status().isOk())
                .andReturn();
        long jobId = objectMapper.readTree(jobRes.getResponse().getContentAsString()).get("id").asLong();

        // IDOR: Client B cannot update Client A's job
        mockMvc.perform(put("/api/jobs/" + jobId)
                        .header("Authorization", "Bearer " + clientBToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jobReq))
                .andExpect(status().isForbidden());

        // 2. Freelancer F submits a proposal
        String proposalReq = String.format(
                "{\"jobId\":%d,\"coverLetter\":\"I have 5+ years of Spring Boot experience and can deliver this REST API cleanly with full tests.\",\"proposedPrice\":1000.00,\"estimatedDays\":10}",
                jobId);
        MvcResult propRes = mockMvc.perform(post("/api/proposals")
                        .header("Authorization", "Bearer " + freelancerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(proposalReq))
                .andExpect(status().isOk())
                .andReturn();
        long proposalId = objectMapper.readTree(propRes.getResponse().getContentAsString()).get("id").asLong();

        // IDOR: Client B cannot view or accept Client A's proposals
        mockMvc.perform(get("/api/proposals/job/" + jobId)
                        .header("Authorization", "Bearer " + clientBToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/proposals/" + proposalId + "/accept")
                        .header("Authorization", "Bearer " + clientBToken))
                .andExpect(status().isForbidden());

        // 3. Client A accepts proposal
        mockMvc.perform(put("/api/proposals/" + proposalId + "/accept")
                        .header("Authorization", "Bearer " + clientAToken)
                        .param("message", "Welcome aboard"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACCEPTED"));

        // 4. Client A creates contract
        String contractReq = String.format("""
                {
                  "proposalId":%d,
                  "title":"API Contract",
                  "description":"Build and test API",
                  "startDate":"2026-12-29T10:00:00",
                  "dueDate":"2027-01-15T10:00:00",
                  "deadline":"2027-01-15T10:00:00"
                }
                """, proposalId);
        MvcResult contractRes = mockMvc.perform(post("/api/contracts")
                        .header("Authorization", "Bearer " + clientAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(contractReq))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.platformFee").value(100.0))
                .andExpect(jsonPath("$.freelancerEarnings").value(900.0))
                .andReturn();
        long contractId = objectMapper.readTree(contractRes.getResponse().getContentAsString()).get("id").asLong();

        // IDOR: Client B cannot view or fund Client A's contract
        mockMvc.perform(get("/api/contracts/" + contractId)
                        .header("Authorization", "Bearer " + clientBToken))
                .andExpect(status().isForbidden());

        // Fetch default milestone
        MvcResult msRes = mockMvc.perform(get("/api/contracts/" + contractId + "/milestones")
                        .header("Authorization", "Bearer " + freelancerToken))
                .andExpect(status().isOk())
                .andReturn();
        long milestoneId = objectMapper.readTree(msRes.getResponse().getContentAsString()).get(0).get("id").asLong();

        // State guard: cannot submit milestone before escrow is funded
        mockMvc.perform(put("/api/contracts/milestones/" + milestoneId + "/submit")
                        .header("Authorization", "Bearer " + freelancerToken)
                        .param("deliverables", "https://github.com/example/repo"))
                .andExpect(status().isBadRequest());

        // 5. Client A initiates escrow order & funds via signed Razorpay captured webhook
        when(razorpayGateway.createOrder(anyLong(), anyString(), anyString())).thenReturn("order_rzp_" + contractId);
        MvcResult initRes = mockMvc.perform(post("/api/payments/escrow/" + contractId)
                        .header("Authorization", "Bearer " + clientAToken))
                .andExpect(status().isOk())
                .andReturn();
        String orderId = objectMapper.readTree(initRes.getResponse().getContentAsString()).get("orderId").asText();

        String webhookPayload = String.format(
                "{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"pay_hf_%d\",\"order_id\":\"%s\",\"amount\":100000,\"currency\":\"INR\",\"status\":\"captured\"}}}}",
                contractId, orderId);
        mockMvc.perform(post("/api/payments/webhook/razorpay")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Razorpay-Signature", hmacSha256(webhookPayload, "test_webhook_secret_123"))
                        .content(webhookPayload))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/contracts/" + contractId)
                        .header("Authorization", "Bearer " + clientAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.escrowFunded").value(true));

        // 6. Freelancer submits milestone
        mockMvc.perform(put("/api/contracts/milestones/" + milestoneId + "/submit")
                        .header("Authorization", "Bearer " + freelancerToken)
                        .param("deliverables", "https://github.com/example/repo"))
                .andExpect(status().isOk());

        // 7. Client A approves milestone -> PAID (net of 10% platform fee)
        mockMvc.perform(put("/api/contracts/milestones/" + milestoneId + "/approve")
                        .header("Authorization", "Bearer " + clientAToken)
                        .param("feedback", "Great work"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amountPaidToFreelancer").value(900.0))
                .andExpect(jsonPath("$.amountInEscrow").value(0.0));

        // Verify MILESTONE_RELEASE (net) and PLATFORM_FEE ledger entries
        List<LedgerEntry> ledgerEntries = ledgerRepository.findByContractIdOrderByCreatedAtAsc(contractId);
        LedgerEntry releaseEntry = ledgerEntries.stream()
                .filter(e -> e.getEntryType() == LedgerEntryType.MILESTONE_RELEASE)
                .findFirst().orElseThrow();
        LedgerEntry feeEntry = ledgerEntries.stream()
                .filter(e -> e.getEntryType() == LedgerEntryType.PLATFORM_FEE)
                .findFirst().orElseThrow();
        assertEquals(0, releaseEntry.getAmount().compareTo(new BigDecimal("900.00")));
        assertEquals(0, feeEntry.getAmount().compareTo(new BigDecimal("100.00")));
        assertNull(feeEntry.getUser());

        // Freelancer cannot withdraw gross amount or more than net earnings
        mockMvc.perform(post("/api/payments/withdraw")
                        .header("Authorization", "Bearer " + freelancerToken)
                        .header("Idempotency-Key", "w-over-gross-" + contractId)
                        .param("amount", "1000.00"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/payments/withdraw")
                        .header("Authorization", "Bearer " + freelancerToken)
                        .header("Idempotency-Key", "w-over-net-" + contractId)
                        .param("amount", "900.01"))
                .andExpect(status().isBadRequest());

        // Withdrawing exact net earnings succeeds
        mockMvc.perform(post("/api/payments/withdraw")
                        .header("Authorization", "Bearer " + freelancerToken)
                        .header("Idempotency-Key", "w-exact-net-" + contractId)
                        .param("amount", "900.00"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amount").value(900.0));

        // 8. Client A completes contract
        mockMvc.perform(put("/api/contracts/" + contractId + "/complete")
                        .header("Authorization", "Bearer " + clientAToken)
                        .param("rating", "5")
                        .param("review", "Excellent delivery"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        // 9. Freelancer submits review
        mockMvc.perform(put("/api/contracts/" + contractId + "/review")
                        .header("Authorization", "Bearer " + freelancerToken)
                        .param("rating", "5")
                        .param("review", "Great client"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.freelancerRating").value(5));
    }

    @Test
    void splitMilestonesReconcileFeeRoundingAndBlockConcurrentOverWithdraw() throws Exception {
        String clientToken = registerAndGetToken("Split Client", "split-c@test.com", "CLIENT");
        String freelancerToken = registerAndGetToken("Split FL", "split-fl@test.com", "FREELANCER");

        MvcResult jobRes = mockMvc.perform(post("/api/jobs")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Split Job","description":"Three-way split rounding test","type":"FIXED_PRICE","budget":100.00,"estimatedDuration":10}
                                """))
                .andExpect(status().isOk())
                .andReturn();
        long jobId = objectMapper.readTree(jobRes.getResponse().getContentAsString()).get("id").asLong();

        MvcResult propRes = mockMvc.perform(post("/api/proposals")
                        .header("Authorization", "Bearer " + freelancerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format(
                                "{\"jobId\":%d,\"coverLetter\":\"Delivering in three milestones with exact cent accounting.\",\"proposedPrice\":100.00,\"estimatedDays\":9}",
                                jobId)))
                .andExpect(status().isOk())
                .andReturn();
        long proposalId = objectMapper.readTree(propRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(put("/api/proposals/" + proposalId + "/accept")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk());

        String contractReq = String.format("""
                {
                  "proposalId":%d,
                  "title":"Split Contract",
                  "description":"33.33 + 33.33 + 33.34",
                  "startDate":"2026-12-29T10:00:00",
                  "dueDate":"2027-01-20T10:00:00",
                  "deadline":"2027-01-20T10:00:00",
                  "milestones":[
                    {"title":"M1","description":"Part 1","amount":33.33,"dueDate":"2027-01-05T10:00:00","sequence":1},
                    {"title":"M2","description":"Part 2","amount":33.33,"dueDate":"2027-01-12T10:00:00","sequence":2},
                    {"title":"M3","description":"Part 3","amount":33.34,"dueDate":"2027-01-20T10:00:00","sequence":3}
                  ]
                }
                """, proposalId);
        MvcResult contractRes = mockMvc.perform(post("/api/contracts")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(contractReq))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.platformFee").value(10.0))
                .andExpect(jsonPath("$.freelancerEarnings").value(90.0))
                .andReturn();
        long contractId = objectMapper.readTree(contractRes.getResponse().getContentAsString()).get("id").asLong();

        // Fund escrow via signed webhook
        when(razorpayGateway.createOrder(anyLong(), anyString(), anyString())).thenReturn("order_split_" + contractId);
        mockMvc.perform(post("/api/payments/escrow/" + contractId)
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk());
        String webhookPayload = String.format(
                "{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"pay_split_%d\",\"order_id\":\"order_split_%d\",\"amount\":10000,\"currency\":\"INR\",\"status\":\"captured\"}}}}",
                contractId, contractId);
        mockMvc.perform(post("/api/payments/webhook/razorpay")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Razorpay-Signature", hmacSha256(webhookPayload, "test_webhook_secret_123"))
                        .content(webhookPayload))
                .andExpect(status().isOk());

        // Submit and approve all 3 milestones
        JsonNode milestones = objectMapper.readTree(mockMvc.perform(get("/api/contracts/" + contractId + "/milestones")
                        .header("Authorization", "Bearer " + freelancerToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());

        for (int i = 0; i < 3; i++) {
            long mId = milestones.get(i).get("id").asLong();
            mockMvc.perform(put("/api/contracts/milestones/" + mId + "/submit")
                            .header("Authorization", "Bearer " + freelancerToken)
                            .param("deliverables", "Delivery " + (i + 1)))
                    .andExpect(status().isOk());
            mockMvc.perform(put("/api/contracts/milestones/" + mId + "/approve")
                            .header("Authorization", "Bearer " + clientToken))
                    .andExpect(status().isOk());
        }

        // Exact reconciliation: 3.33 + 3.33 + 3.34 = 10.00 fee, 30.00 x 3 = 90.00 net, 0.00 escrow left
        mockMvc.perform(get("/api/contracts/" + contractId)
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amountPaidToFreelancer").value(90.0))
                .andExpect(jsonPath("$.amountInEscrow").value(0.0));

        List<LedgerEntry> entries = ledgerRepository.findByContractIdOrderByCreatedAtAsc(contractId);
        BigDecimal totalFees = entries.stream()
                .filter(e -> e.getEntryType() == LedgerEntryType.PLATFORM_FEE)
                .map(LedgerEntry::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalReleased = entries.stream()
                .filter(e -> e.getEntryType() == LedgerEntryType.MILESTONE_RELEASE)
                .map(LedgerEntry::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        assertEquals(0, totalFees.compareTo(new BigDecimal("10.00")));
        assertEquals(0, totalReleased.compareTo(new BigDecimal("90.00")));

        // Cannot withdraw even 1 cent over net earnings
        mockMvc.perform(post("/api/payments/withdraw")
                        .header("Authorization", "Bearer " + freelancerToken)
                        .header("Idempotency-Key", "split-over-" + contractId)
                        .param("amount", "90.01"))
                .andExpect(status().isBadRequest());

        // Concurrent withdrawals with different idempotency keys: exactly 1 succeeds (200), 1 fails (400)
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        Future<Integer> w1 = pool.submit(() -> {
            ready.countDown();
            start.await();
            return mockMvc.perform(post("/api/payments/withdraw")
                            .header("Authorization", "Bearer " + freelancerToken)
                            .header("Idempotency-Key", "split-w1-" + contractId)
                            .param("amount", "90.00"))
                    .andReturn().getResponse().getStatus();
        });
        Future<Integer> w2 = pool.submit(() -> {
            ready.countDown();
            start.await();
            return mockMvc.perform(post("/api/payments/withdraw")
                            .header("Authorization", "Bearer " + freelancerToken)
                            .header("Idempotency-Key", "split-w2-" + contractId)
                            .param("amount", "90.00"))
                    .andReturn().getResponse().getStatus();
        });
        ready.await();
        start.countDown();
        int s1 = w1.get();
        int s2 = w2.get();
        pool.shutdown();

        List<Integer> statuses = List.of(s1, s2).stream().sorted().toList();
        assertEquals(List.of(200, 400), statuses);
    }
}
