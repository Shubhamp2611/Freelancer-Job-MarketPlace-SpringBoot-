package com.marketplace;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.marketplace.contract.ContractRepository;
import com.marketplace.contract.ContractService;
import com.marketplace.contract.MilestoneRepository;
import com.marketplace.payment.LedgerEntry;
import com.marketplace.payment.LedgerEntryRepository;
import com.marketplace.payment.LedgerEntryType;
import com.marketplace.payment.LedgerStatus;
import com.marketplace.payment.PaymentService;
import com.marketplace.payment.RazorpayGateway;
import com.marketplace.user.UserRepository;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:rzpsec;DB_CLOSE_DELAY=-1",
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
class RazorpayEscrowSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ContractRepository contractRepository;

    @Autowired
    private MilestoneRepository milestoneRepository;

    @Autowired
    private LedgerEntryRepository ledgerRepository;

    @Autowired
    private ContractService contractService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TransactionTemplate transactionTemplate;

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

    private long[] setupActiveContract(String clientToken, String freelancerToken) throws Exception {
        MvcResult jobRes = mockMvc.perform(post("/api/jobs")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Escrow Security Job","description":"Verify Razorpay order and webhook security","type":"FIXED_PRICE","budget":500.00,"estimatedDuration":7}
                                """))
                .andExpect(status().isOk())
                .andReturn();
        long jobId = objectMapper.readTree(jobRes.getResponse().getContentAsString()).get("id").asLong();

        MvcResult propRes = mockMvc.perform(post("/api/proposals")
                        .header("Authorization", "Bearer " + freelancerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format(
                                "{\"jobId\":%d,\"coverLetter\":\"Experienced backend engineer ready to deliver with full security tests.\",\"proposedPrice\":500.00,\"estimatedDays\":5}",
                                jobId)))
                .andExpect(status().isOk())
                .andReturn();
        long proposalId = objectMapper.readTree(propRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(put("/api/proposals/" + proposalId + "/accept")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk());

        MvcResult contractRes = mockMvc.perform(post("/api/contracts")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format(
                                "{\"proposalId\":%d,\"title\":\"Escrow Contract\",\"description\":\"Security test\",\"startDate\":\"2026-12-29T10:00:00\",\"dueDate\":\"2027-01-10T10:00:00\",\"deadline\":\"2027-01-10T10:00:00\"}",
                                proposalId)))
                .andExpect(status().isOk())
                .andReturn();
        long contractId = objectMapper.readTree(contractRes.getResponse().getContentAsString()).get("id").asLong();

        when(razorpayGateway.createOrder(anyLong(), anyString(), anyString())).thenReturn("order_sec_" + contractId);
        mockMvc.perform(post("/api/payments/escrow/" + contractId)
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderId").value("order_sec_" + contractId));

        return new long[]{contractId};
    }

    @Test
    void unpaidContractCannotBeFundedAndRejectsInvalidWebhookOrAnotherClientOrder() throws Exception {
        String client1 = registerAndGetToken("C1", "c1-rzp@test.com", "CLIENT");
        String client2 = registerAndGetToken("C2", "c2-rzp@test.com", "CLIENT");
        String freelancer = registerAndGetToken("FL", "fl-rzp@test.com", "FREELANCER");

        long contract1 = setupActiveContract(client1, freelancer)[0];
        long contract2 = setupActiveContract(client2, freelancer)[0];
        String order1 = "order_sec_" + contract1;
        String order2 = "order_sec_" + contract2;

        // 1. Direct PUT /api/contracts/{id}/fund-escrow is removed (not 200)
        int directStatus = mockMvc.perform(put("/api/contracts/" + contract1 + "/fund-escrow")
                        .header("Authorization", "Bearer " + client1))
                .andReturn().getResponse().getStatus();
        assertTrue(directStatus >= 400);
        assertFalse(contractRepository.findById(contract1).orElseThrow().getEscrowFunded());

        // 2. Wrong webhook signature -> 403, stays unfunded
        String validPayload = String.format(
                "{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"pay_1\",\"order_id\":\"%s\",\"amount\":50000,\"currency\":\"INR\",\"status\":\"captured\"}}}}",
                order1);
        mockMvc.perform(post("/api/payments/webhook/razorpay")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Razorpay-Signature", "bad_signature")
                        .content(validPayload))
                .andExpect(status().isForbidden());
        assertFalse(contractRepository.findById(contract1).orElseThrow().getEscrowFunded());

        // 3. Wrong amount -> 400, stays unfunded
        String wrongAmountPayload = String.format(
                "{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"pay_2\",\"order_id\":\"%s\",\"amount\":100,\"currency\":\"INR\",\"status\":\"captured\"}}}}",
                order1);
        mockMvc.perform(post("/api/payments/webhook/razorpay")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Razorpay-Signature", hmacSha256(wrongAmountPayload, "test_webhook_secret_123"))
                        .content(wrongAmountPayload))
                .andExpect(status().isBadRequest());
        assertFalse(contractRepository.findById(contract1).orElseThrow().getEscrowFunded());

        // 4. Failed payment event -> 200 ignored, stays unfunded
        String failedPayload = String.format(
                "{\"event\":\"payment.failed\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"pay_3\",\"order_id\":\"%s\",\"amount\":50000,\"currency\":\"INR\",\"status\":\"failed\"}}}}",
                order1);
        mockMvc.perform(post("/api/payments/webhook/razorpay")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Razorpay-Signature", hmacSha256(failedPayload, "test_webhook_secret_123"))
                        .content(failedPayload))
                .andExpect(status().isOk());
        assertFalse(contractRepository.findById(contract1).orElseThrow().getEscrowFunded());

        // 5. Another client's order in /verify -> 403, stays unfunded
        String verifyOtherOrder = String.format(
                "{\"razorpayOrderId\":\"%s\",\"razorpayPaymentId\":\"pay_4\",\"razorpaySignature\":\"%s\"}",
                order2, hmacSha256(order2 + "|pay_4", "rzp_test_secret_123456"));
        mockMvc.perform(post("/api/payments/escrow/" + contract1 + "/verify")
                        .header("Authorization", "Bearer " + client1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(verifyOtherOrder))
                .andExpect(status().isForbidden());
        assertFalse(contractRepository.findById(contract1).orElseThrow().getEscrowFunded());
    }

    @Test
    void simultaneousVerifyAndWebhookFundContractExactlyOnce() throws Exception {
        String client = registerAndGetToken("Conc Client", "conc-c@test.com", "CLIENT");
        String freelancer = registerAndGetToken("Conc FL", "conc-fl@test.com", "FREELANCER");
        long contractId = setupActiveContract(client, freelancer)[0];
        String orderId = "order_sec_" + contractId;
        String paymentId = "pay_conc_" + contractId;

        when(razorpayGateway.fetchPayment(paymentId)).thenReturn(
                new RazorpayGateway.RazorpayPayment(paymentId, orderId, 50000L, "INR", "captured"));

        String verifyBody = String.format(
                "{\"razorpayOrderId\":\"%s\",\"razorpayPaymentId\":\"%s\",\"razorpaySignature\":\"%s\"}",
                orderId, paymentId, hmacSha256(orderId + "|" + paymentId, "rzp_test_secret_123456"));
        String webhookPayload = String.format(
                "{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"%s\",\"order_id\":\"%s\",\"amount\":50000,\"currency\":\"INR\",\"status\":\"captured\"}}}}",
                paymentId, orderId);
        String webhookSig = hmacSha256(webhookPayload, "test_webhook_secret_123");

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);

        Future<Integer> f1 = pool.submit(() -> {
            ready.countDown();
            start.await();
            return mockMvc.perform(post("/api/payments/escrow/" + contractId + "/verify")
                            .header("Authorization", "Bearer " + client)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(verifyBody))
                    .andReturn().getResponse().getStatus();
        });
        Future<Integer> f2 = pool.submit(() -> {
            ready.countDown();
            start.await();
            return mockMvc.perform(post("/api/payments/webhook/razorpay")
                            .contentType(MediaType.APPLICATION_JSON)
                            .header("X-Razorpay-Signature", webhookSig)
                            .content(webhookPayload))
                    .andReturn().getResponse().getStatus();
        });

        ready.await();
        start.countDown();
        assertEquals(200, f1.get());
        assertEquals(200, f2.get());
        pool.shutdown();

        assertTrue(contractRepository.findById(contractId).orElseThrow().getEscrowFunded());
        List<LedgerEntry> completedHolds = ledgerRepository.findByContractIdOrderByCreatedAtAsc(contractId).stream()
                .filter(e -> e.getEntryType() == LedgerEntryType.ESCROW_HOLD && e.getStatus() == LedgerStatus.COMPLETED)
                .toList();
        assertEquals(1, completedHolds.size());
    }

    @Test
    void missingRazorpayKeysFailClosedOutsideDev() {
        PaymentService nonDevService = new PaymentService(
                ledgerRepository, contractRepository, milestoneRepository, contractService, userRepository, razorpayGateway,
                objectMapper, new MockEnvironment(), transactionTemplate, "", "", "", "INR");
        assertThrows(IllegalStateException.class, () -> nonDevService.initiateEscrowPayment(1L, 1L));
        assertThrows(IllegalStateException.class, () -> nonDevService.verifyEscrowPayment(1L, 1L, "o", "p", "s"));
        assertThrows(IllegalStateException.class, () -> nonDevService.handleRazorpayWebhook("{}", "sig"));
    }
}
