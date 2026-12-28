package com.marketplace.payment;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import com.marketplace.contract.Contract;
import com.marketplace.contract.ContractRepository;
import com.marketplace.contract.ContractService;
import com.marketplace.contract.Milestone;
import com.marketplace.user.User;

import jakarta.transaction.Transactional;

@Service
@Transactional
public class PaymentService {

    private final LedgerEntryRepository ledgerRepository;
    private final ContractRepository contractRepository;
    private final ContractService contractService;
    private final String webhookSecret;

    public PaymentService(LedgerEntryRepository ledgerRepository,
                          ContractRepository contractRepository,
                          ContractService contractService,
                          @Value("${razorpay.webhook-secret:}") String webhookSecret) {
        this.ledgerRepository = ledgerRepository;
        this.contractRepository = contractRepository;
        this.contractService = contractService;
        this.webhookSecret = webhookSecret;
    }

    public Map<String, Object> initiateEscrowPayment(Long contractId, Long clientId) {
        Contract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> new RuntimeException("Contract not found"));
        if (!contract.getClient().getId().equals(clientId)) {
            throw new AccessDeniedException("Only the contract client can initiate escrow payment");
        }
        String key = "escrow-init-" + contractId;
        LedgerEntry entry = ledgerRepository.findByIdempotencyKey(key).orElseGet(() -> {
            LedgerEntry e = new LedgerEntry();
            e.setContract(contract);
            e.setUser(contract.getClient());
            e.setEntryType(LedgerEntryType.ESCROW_HOLD);
            e.setAmount(contract.getTotalAmount());
            e.setIdempotencyKey(key);
            e.setProviderReference("order_test_" + contractId);
            e.setStatus(LedgerStatus.PENDING);
            return ledgerRepository.save(e);
        });
        return Map.of(
                "contractId", contractId,
                "orderId", entry.getProviderReference(),
                "amount", entry.getAmount(),
                "status", entry.getStatus().name()
        );
    }

    public void handleRazorpayWebhook(String rawPayload, String signature, Long contractId, String paymentId) {
        if (webhookSecret == null || webhookSecret.isBlank()) {
            throw new IllegalStateException("razorpay.webhook-secret is not configured");
        }
        if (signature == null || !verifyHmacSha256(rawPayload, signature, webhookSecret)) {
            throw new AccessDeniedException("Invalid Razorpay webhook signature");
        }
        Contract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> new RuntimeException("Contract not found"));

        String holdKey = "escrow-hold-" + contractId;
        if (ledgerRepository.findByIdempotencyKey(holdKey).isPresent()) {
            return; // Idempotent: already processed
        }
        if (!Boolean.TRUE.equals(contract.getEscrowFunded())) {
            contractService.fundEscrow(contractId, contract.getClient().getId());
        }
        recordEntry(contract, null, contract.getClient(), LedgerEntryType.ESCROW_HOLD,
                contract.getTotalAmount(), holdKey, paymentId, LedgerStatus.COMPLETED);
    }

    public void recordMilestoneRelease(Contract contract, Milestone milestone) {
        String releaseKey = "milestone-release-" + milestone.getId();
        if (ledgerRepository.findByIdempotencyKey(releaseKey).isPresent()) {
            return;
        }
        recordEntry(contract, milestone, contract.getFreelancer(), LedgerEntryType.MILESTONE_RELEASE,
                milestone.getAmount(), releaseKey, null, LedgerStatus.COMPLETED);
    }

    public List<LedgerEntry> getHistory(Long userId) {
        return ledgerRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public LedgerEntry withdraw(Long freelancerId, User freelancer, BigDecimal amount, String idempotencyKey) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new RuntimeException("Withdrawal amount must be positive");
        }
        String key = (idempotencyKey != null && !idempotencyKey.isBlank())
                ? idempotencyKey
                : "withdraw-" + freelancerId + "-" + System.currentTimeMillis();
        return ledgerRepository.findByIdempotencyKey(key).orElseGet(() -> {
            List<LedgerEntry> entries = ledgerRepository.findByUserIdOrderByCreatedAtDesc(freelancerId);
            BigDecimal released = entries.stream()
                    .filter(e -> e.getEntryType() == LedgerEntryType.MILESTONE_RELEASE && e.getStatus() == LedgerStatus.COMPLETED)
                    .map(LedgerEntry::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal withdrawn = entries.stream()
                    .filter(e -> e.getEntryType() == LedgerEntryType.WITHDRAWAL && e.getStatus() == LedgerStatus.COMPLETED)
                    .map(LedgerEntry::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal available = released.subtract(withdrawn);
            if (amount.compareTo(available) > 0) {
                throw new RuntimeException("Insufficient available balance for withdrawal");
            }
            LedgerEntry w = new LedgerEntry();
            w.setContract(entries.stream().findFirst().map(LedgerEntry::getContract)
                    .orElseThrow(() -> new RuntimeException("No contract earnings found")));
            w.setUser(freelancer);
            w.setEntryType(LedgerEntryType.WITHDRAWAL);
            w.setAmount(amount);
            w.setIdempotencyKey(key);
            w.setStatus(LedgerStatus.COMPLETED);
            return ledgerRepository.save(w);
        });
    }

    private void recordEntry(Contract contract, Milestone milestone, User user, LedgerEntryType type,
                             BigDecimal amount, String key, String providerRef, LedgerStatus status) {
        LedgerEntry entry = new LedgerEntry();
        entry.setContract(contract);
        entry.setMilestone(milestone);
        entry.setUser(user);
        entry.setEntryType(type);
        entry.setAmount(amount);
        entry.setIdempotencyKey(key);
        entry.setProviderReference(providerRef);
        entry.setStatus(status);
        ledgerRepository.save(entry);
    }

    static boolean verifyHmacSha256(String payload, String expectedHex, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] digest = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            String actualHex = HexFormat.of().formatHex(digest);
            return MessageDigest.isEqual(
                    actualHex.getBytes(StandardCharsets.UTF_8),
                    expectedHex.toLowerCase().getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            return false;
        }
    }
}
