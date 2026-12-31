package com.marketplace;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import java.util.List;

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
import com.marketplace.payment.LedgerEntry;
import com.marketplace.payment.LedgerEntryRepository;
import com.marketplace.payment.LedgerEntryType;
import com.marketplace.payment.LedgerStatus;
import com.marketplace.payment.RazorpayGateway;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:milestoneescrowdb;DB_CLOSE_DELAY=-1",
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
        "razorpay.webhook-secret=test_webhook_secret_123",
        "razorpay.currency=INR"
})
@AutoConfigureMockMvc
class MilestoneEscrowTest {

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
        return json.get("accessToken").asText();
    }

    @Test
    void perMilestoneEscrowPartialFundReleaseAndCancelRefund() throws Exception {
        String clientToken = registerAndGetToken("MS Client", "ms-client@test.com", "CLIENT");
        String flToken = registerAndGetToken("MS Freelancer", "ms-fl@test.com", "FREELANCER");

        MvcResult jobRes = mockMvc.perform(post("/api/jobs")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Split Escrow Job","description":"Two milestone escrow test","type":"FIXED_PRICE","budget":1000.00,"estimatedDuration":14}
                                """))
                .andExpect(status().isOk())
                .andReturn();
        long jobId = objectMapper.readTree(jobRes.getResponse().getContentAsString()).get("id").asLong();

        MvcResult propRes = mockMvc.perform(post("/api/proposals")
                        .header("Authorization", "Bearer " + flToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format(
                                "{\"jobId\":%d,\"coverLetter\":\"Delivering in two clean milestones with full tests and documentation.\",\"proposedPrice\":1000.00,\"estimatedDays\":14}",
                                jobId)))
                .andExpect(status().isOk())
                .andReturn();
        long propId = objectMapper.readTree(propRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(put("/api/proposals/" + propId + "/accept")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk());

        String contractReq = String.format("""
                {
                  "proposalId":%d,
                  "title":"Two Milestone Contract",
                  "description":"M1 300 and M2 700",
                  "startDate":"2026-12-30T10:00:00",
                  "dueDate":"2027-01-20T10:00:00",
                  "deadline":"2027-01-20T10:00:00",
                  "milestones":[
                    {"title":"M1","description":"Phase 1","amount":300.00,"dueDate":"2027-01-10T10:00:00","sequence":1},
                    {"title":"M2","description":"Phase 2","amount":700.00,"dueDate":"2027-01-20T10:00:00","sequence":2}
                  ]
                }
                """, propId);
        MvcResult cRes = mockMvc.perform(post("/api/contracts")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(contractReq))
                .andExpect(status().isOk())
                .andReturn();
        long contractId = objectMapper.readTree(cRes.getResponse().getContentAsString()).get("id").asLong();

        MvcResult msRes = mockMvc.perform(get("/api/contracts/" + contractId + "/milestones")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode msArr = objectMapper.readTree(msRes.getResponse().getContentAsString());
        long m1Id = msArr.get(0).get("id").asLong();
        long m2Id = msArr.get(1).get("id").asLong();

        // Fund M1 only via webhook
        when(razorpayGateway.createOrder(anyLong(), anyString(), anyString()))
                .thenReturn("order_m1_" + m1Id)
                .thenReturn("order_m2_" + m2Id);

        mockMvc.perform(post("/api/payments/escrow/milestones/" + m1Id)
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderId").value("order_m1_" + m1Id));

        String m1Webhook = String.format(
                "{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"pay_m1_%d\",\"order_id\":\"order_m1_%d\",\"amount\":30000,\"currency\":\"INR\",\"status\":\"captured\"}}}}",
                m1Id, m1Id);
        String m1Sig = hmacSha256(m1Webhook, "test_webhook_secret_123");

        // Send twice — must stay idempotent
        mockMvc.perform(post("/api/payments/webhook/razorpay")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Razorpay-Signature", m1Sig)
                        .content(m1Webhook))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/payments/webhook/razorpay")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Razorpay-Signature", m1Sig)
                        .content(m1Webhook))
                .andExpect(status().isOk());

        long m1CompletedHolds = ledgerRepository.findByMilestoneIdOrderByCreatedAtAsc(m1Id).stream()
                .filter(e -> e.getEntryType() == LedgerEntryType.ESCROW_HOLD && e.getStatus() == LedgerStatus.COMPLETED)
                .count();
        assertEquals(1, m1CompletedHolds);

        // Full-contract escrow must be rejected once any milestone is funded
        mockMvc.perform(post("/api/payments/escrow/" + contractId)
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isBadRequest());

        // Unfunded M2 cannot be submitted
        mockMvc.perform(put("/api/contracts/milestones/" + m2Id + "/submit")
                        .header("Authorization", "Bearer " + flToken)
                        .param("deliverables", "Premature"))
                .andExpect(status().isBadRequest());

        // Funded M1 can be submitted and approved (270 net + 30 fee)
        mockMvc.perform(put("/api/contracts/milestones/" + m1Id + "/submit")
                        .header("Authorization", "Bearer " + flToken)
                        .param("deliverables", "M1 complete"))
                .andExpect(status().isOk());
        mockMvc.perform(put("/api/contracts/milestones/" + m1Id + "/approve")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amountPaidToFreelancer").value(270.0))
                .andExpect(jsonPath("$.amountInEscrow").value(0.0));

        // Paid M1 cannot be cancelled or refunded
        mockMvc.perform(post("/api/contracts/milestones/" + m1Id + "/cancel")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isBadRequest());

        // Fund M2 via /verify (external fetch mocked outside DB lock)
        mockMvc.perform(post("/api/payments/escrow/milestones/" + m2Id)
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk());
        String orderM2 = "order_m2_" + m2Id;
        String payM2 = "pay_m2_" + m2Id;
        String sigM2 = hmacSha256(orderM2 + "|" + payM2, "rzp_test_secret_123456");
        when(razorpayGateway.fetchPayment(payM2))
                .thenReturn(new RazorpayGateway.RazorpayPayment(payM2, orderM2, 70000L, "INR", "captured"));

        mockMvc.perform(post("/api/payments/escrow/milestones/" + m2Id + "/verify")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format(
                                "{\"razorpayOrderId\":\"%s\",\"razorpayPaymentId\":\"%s\",\"razorpaySignature\":\"%s\"}",
                                orderM2, payM2, sigM2)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.escrowFunded").value(true));

        // Cancel funded M2 -> refunds exact 700.00 only, leaving M1 release/fee untouched
        mockMvc.perform(post("/api/contracts/milestones/" + m2Id + "/cancel")
                        .header("Authorization", "Bearer " + clientToken)
                        .param("reason", "Scope reduced"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amountInEscrow").value(0.0));

        List<LedgerEntry> m2Entries = ledgerRepository.findByMilestoneIdOrderByCreatedAtAsc(m2Id);
        BigDecimal m2Refund = m2Entries.stream()
                .filter(e -> e.getEntryType() == LedgerEntryType.REFUND && e.getStatus() == LedgerStatus.COMPLETED)
                .map(LedgerEntry::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        assertEquals(0, new BigDecimal("700.00").compareTo(m2Refund));

        // Contract can now complete with M1 PAID and M2 CANCELLED
        mockMvc.perform(put("/api/contracts/" + contractId + "/complete")
                        .header("Authorization", "Bearer " + clientToken)
                        .param("rating", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));
    }
}
