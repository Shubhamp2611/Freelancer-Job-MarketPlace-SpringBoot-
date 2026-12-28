package com.marketplace.payment;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.marketplace.security.SecurityUtil;
import com.marketplace.user.User;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;
    private final SecurityUtil securityUtil;
    private final ObjectMapper objectMapper;

    public PaymentController(PaymentService paymentService, SecurityUtil securityUtil, ObjectMapper objectMapper) {
        this.paymentService = paymentService;
        this.securityUtil = securityUtil;
        this.objectMapper = objectMapper;
    }

    @PostMapping("/escrow/{contractId}")
    public ResponseEntity<Map<String, Object>> initiateEscrow(@PathVariable Long contractId) {
        Long clientId = securityUtil.getCurrentUserId();
        return ResponseEntity.ok(paymentService.initiateEscrowPayment(contractId, clientId));
    }

    @PostMapping("/webhook/razorpay")
    public ResponseEntity<Map<String, String>> razorpayWebhook(
            @RequestBody String rawPayload,
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature) throws Exception {
        JsonNode root = objectMapper.readTree(rawPayload);
        long contractId = root.path("contractId").asLong();
        String paymentId = root.path("paymentId").asText("pay_test");
        paymentService.handleRazorpayWebhook(rawPayload, signature, contractId, paymentId);
        return ResponseEntity.ok(Map.of("status", "ok"));
    }

    @GetMapping("/history")
    public ResponseEntity<List<LedgerEntry>> getHistory() {
        return ResponseEntity.ok(paymentService.getHistory(securityUtil.getCurrentUserId()));
    }

    @PostMapping("/withdraw")
    public ResponseEntity<LedgerEntry> withdraw(
            @RequestParam BigDecimal amount,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey) {
        User user = securityUtil.getCurrentUser();
        return ResponseEntity.ok(paymentService.withdraw(user.getId(), user, amount, idempotencyKey));
    }
}
