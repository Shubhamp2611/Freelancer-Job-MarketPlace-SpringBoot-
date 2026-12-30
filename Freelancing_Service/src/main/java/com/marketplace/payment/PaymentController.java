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

import com.marketplace.security.SecurityUtil;
import com.marketplace.user.User;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;
    private final SecurityUtil securityUtil;

    public PaymentController(PaymentService paymentService, SecurityUtil securityUtil) {
        this.paymentService = paymentService;
        this.securityUtil = securityUtil;
    }

    @PostMapping("/escrow/{contractId}")
    public ResponseEntity<Map<String, Object>> initiateEscrow(@PathVariable Long contractId) {
        Long clientId = securityUtil.getCurrentUserId();
        return ResponseEntity.ok(paymentService.initiateEscrowPayment(contractId, clientId));
    }

    @PostMapping("/escrow/{contractId}/verify")
    public ResponseEntity<Map<String, Object>> verifyEscrow(
            @PathVariable Long contractId,
            @RequestBody Map<String, String> payload) {
        Long clientId = securityUtil.getCurrentUserId();
        return ResponseEntity.ok(paymentService.verifyEscrowPayment(
                contractId,
                clientId,
                payload.get("razorpayOrderId"),
                payload.get("razorpayPaymentId"),
                payload.get("razorpaySignature")
        ));
    }

    @PostMapping("/escrow/milestones/{milestoneId}")
    public ResponseEntity<Map<String, Object>> initiateMilestoneEscrow(@PathVariable Long milestoneId) {
        Long clientId = securityUtil.getCurrentUserId();
        return ResponseEntity.ok(paymentService.initiateMilestoneEscrowPayment(milestoneId, clientId));
    }

    @PostMapping("/escrow/milestones/{milestoneId}/verify")
    public ResponseEntity<Map<String, Object>> verifyMilestoneEscrow(
            @PathVariable Long milestoneId,
            @RequestBody Map<String, String> payload) {
        Long clientId = securityUtil.getCurrentUserId();
        return ResponseEntity.ok(paymentService.verifyMilestoneEscrowPayment(
                milestoneId,
                clientId,
                payload.get("razorpayOrderId"),
                payload.get("razorpayPaymentId"),
                payload.get("razorpaySignature")
        ));
    }

    @PostMapping("/webhook/razorpay")
    public ResponseEntity<Map<String, String>> razorpayWebhook(
            @RequestBody String rawPayload,
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature) {
        paymentService.handleRazorpayWebhook(rawPayload, signature);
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
