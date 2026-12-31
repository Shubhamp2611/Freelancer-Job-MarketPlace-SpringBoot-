package com.marketplace.payment;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.marketplace.contract.Contract;
import com.marketplace.contract.ContractRepository;
import com.marketplace.contract.ContractService;
import com.marketplace.contract.ContractStatus;
import com.marketplace.contract.Milestone;
import com.marketplace.contract.MilestoneRepository;
import com.marketplace.contract.MilestoneStatus;
import com.marketplace.user.User;
import com.marketplace.user.UserRepository;

import jakarta.transaction.Transactional;

@Service
@Transactional
public class PaymentService {

    private final LedgerEntryRepository ledgerRepository;
    private final ContractRepository contractRepository;
    private final MilestoneRepository milestoneRepository;
    private final ContractService contractService;
    private final UserRepository userRepository;
    private final RazorpayGateway razorpayGateway;
    private final ObjectMapper objectMapper;
    private final Environment environment;
    private final TransactionTemplate transactionTemplate;
    private final String keyId;
    private final String keySecret;
    private final String webhookSecret;
    private final String currency;

    public PaymentService(LedgerEntryRepository ledgerRepository,
                          ContractRepository contractRepository,
                          MilestoneRepository milestoneRepository,
                          ContractService contractService,
                          UserRepository userRepository,
                          RazorpayGateway razorpayGateway,
                          ObjectMapper objectMapper,
                          Environment environment,
                          TransactionTemplate transactionTemplate,
                          @Value("${razorpay.key-id:}") String keyId,
                          @Value("${razorpay.key-secret:}") String keySecret,
                          @Value("${razorpay.webhook-secret:}") String webhookSecret,
                          @Value("${razorpay.currency:INR}") String currency) {
        this.ledgerRepository = ledgerRepository;
        this.contractRepository = contractRepository;
        this.milestoneRepository = milestoneRepository;
        this.contractService = contractService;
        this.userRepository = userRepository;
        this.razorpayGateway = razorpayGateway;
        this.objectMapper = objectMapper;
        this.environment = environment;
        this.transactionTemplate = transactionTemplate;
        this.keyId = keyId;
        this.keySecret = keySecret;
        this.webhookSecret = webhookSecret;
        this.currency = currency;
    }

    public Map<String, Object> initiateEscrowPayment(Long contractId, Long clientId) {
        boolean isDev = isDevProfile();
        boolean hasKeys = keyId != null && !keyId.isBlank() && keySecret != null && !keySecret.isBlank();
        if (!hasKeys && !isDev) {
            throw new IllegalStateException("Razorpay keys are not configured");
        }

        Contract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> new RuntimeException("Contract not found"));
        if (!contract.getClient().getId().equals(clientId)) {
            throw new AccessDeniedException("Only the contract client can initiate escrow payment");
        }
        if (contract.getStatus() != ContractStatus.ACTIVE) {
            throw new RuntimeException("Cannot initiate escrow for a non-active contract");
        }
        if (Boolean.TRUE.equals(contract.getEscrowFunded())) {
            throw new RuntimeException("Escrow is already funded");
        }
        boolean hasFundedOrCancelledMilestone = milestoneRepository
                .findByContractOrderBySequenceAsc(contract)
                .stream()
                .anyMatch(m -> Boolean.TRUE.equals(m.getEscrowFunded())
                        || m.getStatus() == MilestoneStatus.CANCELLED);
        if (hasFundedOrCancelledMilestone) {
            throw new IllegalStateException(
                    "Cannot fund full contract escrow when a milestone is already funded or cancelled. Fund remaining milestones individually.");
        }

        String initKey = "escrow-init-" + contractId;
        LedgerEntry entry = ledgerRepository.findByIdempotencyKey(initKey).orElseGet(() -> {
            long amountPaise = toPaise(contract.getTotalAmount());
            String orderId = hasKeys
                    ? razorpayGateway.createOrder(amountPaise, currency, "contract_" + contractId)
                    : "order_test_" + contractId;
            LedgerEntry e = new LedgerEntry();
            e.setContract(contract);
            e.setUser(contract.getClient());
            e.setEntryType(LedgerEntryType.ESCROW_HOLD);
            e.setAmount(contract.getTotalAmount());
            e.setIdempotencyKey(initKey);
            e.setProviderReference(orderId);
            e.setStatus(LedgerStatus.PENDING);
            return ledgerRepository.save(e);
        });
        return Map.of(
                "contractId", contractId,
                "orderId", entry.getProviderReference(),
                "amount", entry.getAmount(),
                "currency", currency,
                "status", entry.getStatus().name(),
                "keyId", keyId != null ? keyId : ""
        );
    }

    @Transactional(Transactional.TxType.NOT_SUPPORTED)
    public Map<String, Object> verifyEscrowPayment(Long contractId, Long clientId,
                                                    String orderId, String paymentId, String signature) {
        if (keyId == null || keyId.isBlank() || keySecret == null || keySecret.isBlank()) {
            throw new IllegalStateException("Razorpay keys are not configured");
        }

        // Validate ownership and HMAC signature in a short read before calling Razorpay over HTTP
        long expectedAmountPaise = transactionTemplate.execute(status -> {
            Contract contract = contractRepository.findById(contractId)
                    .orElseThrow(() -> new RuntimeException("Contract not found"));
            if (!contract.getClient().getId().equals(clientId)) {
                throw new AccessDeniedException("Only the contract client can verify escrow payment");
            }
            LedgerEntry pendingOrder = ledgerRepository.findByProviderReference(orderId)
                    .orElseThrow(() -> new AccessDeniedException("Unknown Razorpay order"));
            if (!pendingOrder.getContract().getId().equals(contractId)) {
                throw new AccessDeniedException("Order does not belong to this contract");
            }
            if (signature == null || !verifyHmacSha256(orderId + "|" + paymentId, signature, keySecret)) {
                throw new AccessDeniedException("Invalid Razorpay payment signature");
            }
            return toPaise(contract.getTotalAmount());
        });

        // External HTTP call happens outside any DB lock or HikariCP connection
        RazorpayGateway.RazorpayPayment payment = razorpayGateway.fetchPayment(paymentId);
        if (!"captured".equalsIgnoreCase(payment.status())) {
            throw new RuntimeException("Payment is not captured");
        }
        if (!orderId.equals(payment.orderId())
                || expectedAmountPaise != payment.amountPaise()
                || !currency.equalsIgnoreCase(payment.currency())) {
            throw new IllegalArgumentException("Razorpay payment details do not match contract order");
        }

        // Lock contract only for the short idempotent ledger + state update
        transactionTemplate.executeWithoutResult(status -> {
            Contract contract = contractRepository.findByIdForUpdate(contractId)
                    .orElseThrow(() -> new RuntimeException("Contract not found"));
            completeEscrowFunding(contract, paymentId);
        });
        return Map.of("contractId", contractId, "escrowFunded", true, "paymentId", paymentId);
    }

    public Map<String, Object> initiateMilestoneEscrowPayment(Long milestoneId, Long clientId) {
        boolean isDev = isDevProfile();
        boolean hasKeys = keyId != null && !keyId.isBlank() && keySecret != null && !keySecret.isBlank();
        if (!hasKeys && !isDev) {
            throw new IllegalStateException("Razorpay keys are not configured");
        }

        Milestone milestone = milestoneRepository.findById(milestoneId)
                .orElseThrow(() -> new RuntimeException("Milestone not found"));
        Contract contract = milestone.getContract();
        if (!contract.getClient().getId().equals(clientId)) {
            throw new AccessDeniedException("Only the contract client can initiate milestone escrow payment");
        }
        if (contract.getStatus() != ContractStatus.ACTIVE) {
            throw new RuntimeException("Cannot initiate escrow for a non-active contract");
        }
        if (Boolean.TRUE.equals(milestone.getEscrowFunded()) || Boolean.TRUE.equals(contract.getEscrowFunded())) {
            throw new RuntimeException("Milestone escrow is already funded");
        }
        if (milestone.getStatus() == MilestoneStatus.CANCELLED
                || milestone.getStatus() == MilestoneStatus.PAID
                || milestone.getStatus() == MilestoneStatus.COMPLETED) {
            throw new RuntimeException("Cannot fund cancelled or completed milestone");
        }

        String initKey = "escrow-init-m-" + milestoneId;
        LedgerEntry entry = ledgerRepository.findByIdempotencyKey(initKey).orElseGet(() -> {
            long amountPaise = toPaise(milestone.getAmount());
            String orderId = hasKeys
                    ? razorpayGateway.createOrder(amountPaise, currency, "milestone_" + milestoneId)
                    : "order_test_m_" + milestoneId;
            LedgerEntry e = new LedgerEntry();
            e.setContract(contract);
            e.setMilestone(milestone);
            e.setUser(contract.getClient());
            e.setEntryType(LedgerEntryType.ESCROW_HOLD);
            e.setAmount(milestone.getAmount());
            e.setIdempotencyKey(initKey);
            e.setProviderReference(orderId);
            e.setStatus(LedgerStatus.PENDING);
            return ledgerRepository.save(e);
        });
        return Map.of(
                "contractId", contract.getId(),
                "milestoneId", milestoneId,
                "orderId", entry.getProviderReference(),
                "amount", entry.getAmount(),
                "currency", currency,
                "status", entry.getStatus().name(),
                "keyId", keyId != null ? keyId : ""
        );
    }

    @Transactional(Transactional.TxType.NOT_SUPPORTED)
    public Map<String, Object> verifyMilestoneEscrowPayment(Long milestoneId, Long clientId,
                                                             String orderId, String paymentId, String signature) {
        if (keyId == null || keyId.isBlank() || keySecret == null || keySecret.isBlank()) {
            throw new IllegalStateException("Razorpay keys are not configured");
        }

        long expectedAmountPaise = transactionTemplate.execute(status -> {
            Milestone milestone = milestoneRepository.findById(milestoneId)
                    .orElseThrow(() -> new RuntimeException("Milestone not found"));
            Contract contract = milestone.getContract();
            if (!contract.getClient().getId().equals(clientId)) {
                throw new AccessDeniedException("Only the contract client can verify milestone escrow payment");
            }
            LedgerEntry pendingOrder = ledgerRepository.findByProviderReference(orderId)
                    .orElseThrow(() -> new AccessDeniedException("Unknown Razorpay order"));
            if (pendingOrder.getMilestone() == null || !pendingOrder.getMilestone().getId().equals(milestoneId)) {
                throw new AccessDeniedException("Order does not belong to this milestone");
            }
            if (signature == null || !verifyHmacSha256(orderId + "|" + paymentId, signature, keySecret)) {
                throw new AccessDeniedException("Invalid Razorpay payment signature");
            }
            return toPaise(milestone.getAmount());
        });

        // External HTTP call happens outside any DB lock or HikariCP connection
        RazorpayGateway.RazorpayPayment payment = razorpayGateway.fetchPayment(paymentId);
        if (!"captured".equalsIgnoreCase(payment.status())) {
            throw new RuntimeException("Payment is not captured");
        }
        if (!orderId.equals(payment.orderId())
                || expectedAmountPaise != payment.amountPaise()
                || !currency.equalsIgnoreCase(payment.currency())) {
            throw new IllegalArgumentException("Razorpay payment details do not match milestone order");
        }

        transactionTemplate.executeWithoutResult(status -> {
            Long contractId = milestoneRepository.findContractIdById(milestoneId)
                    .orElseThrow(() -> new RuntimeException("Milestone not found"));
            Contract contract = contractRepository.findByIdForUpdate(contractId)
                    .orElseThrow(() -> new RuntimeException("Contract not found"));
            Milestone milestone = milestoneRepository.findById(milestoneId)
                    .orElseThrow(() -> new RuntimeException("Milestone not found"));
            completeMilestoneEscrowFunding(contract, milestone, paymentId);
        });
        return Map.of("milestoneId", milestoneId, "escrowFunded", true, "paymentId", paymentId);
    }

    public void handleRazorpayWebhook(String rawPayload, String signature) {
        if (webhookSecret == null || webhookSecret.isBlank()) {
            throw new IllegalStateException("razorpay.webhook-secret is not configured");
        }
        if (signature == null || !verifyHmacSha256(rawPayload, signature, webhookSecret)) {
            throw new AccessDeniedException("Invalid Razorpay webhook signature");
        }

        JsonNode root;
        try {
            root = objectMapper.readTree(rawPayload);
        } catch (Exception e) {
            throw new IllegalArgumentException("Invalid webhook JSON");
        }

        String event = root.path("event").asText("");
        JsonNode paymentEntity = root.path("payload").path("payment").path("entity");
        String status = paymentEntity.path("status").asText("");
        if (!"payment.captured".equals(event) || !"captured".equalsIgnoreCase(status)) {
            return; // Ignore non-captured events (e.g. failed, authorized)
        }

        String orderId = paymentEntity.path("order_id").asText("");
        String paymentId = paymentEntity.path("id").asText("");
        long amountPaise = paymentEntity.path("amount").asLong(-1);
        String eventCurrency = paymentEntity.path("currency").asText("");

        LedgerEntry pendingOrder = ledgerRepository.findByProviderReference(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Unknown Razorpay order: " + orderId));

        Contract contract = contractRepository.findByIdForUpdate(pendingOrder.getContract().getId())
                .orElseThrow(() -> new RuntimeException("Contract not found"));

        if (pendingOrder.getMilestone() != null) {
            Milestone milestone = milestoneRepository.findById(pendingOrder.getMilestone().getId())
                    .orElseThrow(() -> new RuntimeException("Milestone not found"));
            if (toPaise(milestone.getAmount()) != amountPaise || !currency.equalsIgnoreCase(eventCurrency)) {
                throw new IllegalArgumentException("Webhook amount or currency does not match milestone order");
            }
            completeMilestoneEscrowFunding(contract, milestone, paymentId);
            return;
        }

        if (toPaise(contract.getTotalAmount()) != amountPaise || !currency.equalsIgnoreCase(eventCurrency)) {
            throw new IllegalArgumentException("Webhook amount or currency does not match contract order");
        }

        completeEscrowFunding(contract, paymentId);
    }

    private void completeMilestoneEscrowFunding(Contract contract, Milestone milestone, String paymentId) {
        String holdKey = "escrow-hold-m-" + milestone.getId();
        if (ledgerRepository.findByIdempotencyKey(holdKey).isPresent()
                || Boolean.TRUE.equals(milestone.getEscrowFunded())) {
            return; // Idempotent: concurrent /verify + webhook or duplicate webhook succeeds once
        }
        recordEntry(contract, milestone, contract.getClient(), LedgerEntryType.ESCROW_HOLD,
                milestone.getAmount(), holdKey, paymentId, LedgerStatus.COMPLETED);
        contractService.fundMilestoneEscrow(milestone.getId(), contract.getClient().getId());
    }

    private void completeEscrowFunding(Contract contract, String paymentId) {
        String holdKey = "escrow-hold-" + contract.getId();
        if (ledgerRepository.findByIdempotencyKey(holdKey).isPresent()
                || Boolean.TRUE.equals(contract.getEscrowFunded())) {
            return; // Idempotent: concurrent /verify + webhook or duplicate webhook succeeds once
        }
        recordEntry(contract, null, contract.getClient(), LedgerEntryType.ESCROW_HOLD,
                contract.getTotalAmount(), holdKey, paymentId, LedgerStatus.COMPLETED);
        contractService.fundEscrow(contract.getId(), contract.getClient().getId());
    }

    public void recordMilestoneRelease(Contract contract, Milestone milestone) {
        BigDecimal grossAmount = milestone.getAmount();
        BigDecimal feeAmount = grossAmount.multiply(new BigDecimal("0.10")).setScale(2, RoundingMode.HALF_UP);
        BigDecimal netAmount = grossAmount.subtract(feeAmount);
        contractService.recordMilestoneRelease(contract, milestone, netAmount, feeAmount);
    }

    public List<LedgerEntry> getHistory(Long userId) {
        return ledgerRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public LedgerEntry withdraw(Long freelancerId, User freelancer, BigDecimal amount, String idempotencyKey) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new RuntimeException("Withdrawal amount must be positive");
        }
        if (amount.scale() > 2) {
            throw new RuntimeException("Withdrawal amount cannot have more than 2 decimal places");
        }
        String key = (idempotencyKey != null && !idempotencyKey.isBlank())
                ? idempotencyKey
                : "withdraw-" + freelancerId + "-" + System.currentTimeMillis();
        // Serialize concurrent withdrawals per user so different idempotency keys cannot double-spend
        userRepository.findByIdForUpdate(freelancerId)
                .orElseThrow(() -> new RuntimeException("User not found"));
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

    private boolean isDevProfile() {
        return Arrays.asList(environment.getActiveProfiles()).contains("dev");
    }

    static long toPaise(BigDecimal amount) {
        return amount.multiply(new BigDecimal("100")).longValueExact();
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
