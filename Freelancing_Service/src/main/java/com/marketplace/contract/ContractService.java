package com.marketplace.contract;

import com.marketplace.job.Job;
import com.marketplace.job.JobRepository;
import com.marketplace.job.JobStatus;
import com.marketplace.payment.LedgerEntry;
import com.marketplace.payment.LedgerEntryRepository;
import com.marketplace.payment.LedgerEntryType;
import com.marketplace.payment.LedgerStatus;
import com.marketplace.proposal.Proposal;
import com.marketplace.proposal.ProposalRepository;
import com.marketplace.proposal.ProposalStatus;
import com.marketplace.user.User;
import com.marketplace.user.UserRepository;
import jakarta.transaction.Transactional;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class ContractService {
    
    private final ContractRepository contractRepository;
    private final MilestoneRepository milestoneRepository;
    private final ProposalRepository proposalRepository;
    private final JobRepository jobRepository;
    private final UserRepository userRepository;
    private final ContractMessageRepository messageRepository;
    private final LedgerEntryRepository ledgerRepository;
    private final SimpMessagingTemplate messagingTemplate;
    
    public ContractService(ContractRepository contractRepository,
                          MilestoneRepository milestoneRepository,
                          ProposalRepository proposalRepository,
                          JobRepository jobRepository,
                          UserRepository userRepository,
                          ContractMessageRepository messageRepository,
                          LedgerEntryRepository ledgerRepository,
                          SimpMessagingTemplate messagingTemplate) {
        this.contractRepository = contractRepository;
        this.milestoneRepository = milestoneRepository;
        this.proposalRepository = proposalRepository;
        this.jobRepository = jobRepository;
        this.userRepository = userRepository;
        this.messageRepository = messageRepository;
        this.ledgerRepository = ledgerRepository;
        this.messagingTemplate = messagingTemplate;
    }
    
    // Create contract from accepted proposal
    public ContractResponseDTO createContract(CreateContractDTO request, Long clientId) {
        Proposal proposal = proposalRepository.findById(request.getProposalId())
                .orElseThrow(() -> new RuntimeException("Proposal not found"));
        
        User client = userRepository.findById(clientId)
                .orElseThrow(() -> new RuntimeException("Client not found"));
        
        // Verify client owns the proposal
        if (!proposal.getJob().getClient().getId().equals(clientId)) {
            throw new AccessDeniedException("You can only create contracts from your own job proposals");
        }
        
        // Verify proposal is accepted
        if (proposal.getStatus() != ProposalStatus.ACCEPTED) {
            throw new RuntimeException("Cannot create contract from a non-accepted proposal");
        }
        
        // Check if contract already exists for this proposal
        if (contractRepository.findByProposalId(proposal.getId()).isPresent()) {
            throw new RuntimeException("Contract already exists for this proposal");
        }
        
        BigDecimal totalAmount = proposal.getProposedPrice();
        BigDecimal platformFee = totalAmount.multiply(new BigDecimal("0.10")).setScale(2, RoundingMode.HALF_UP);
        BigDecimal freelancerEarnings = totalAmount.subtract(platformFee);

        // Create contract
        Contract contract = new Contract();
        contract.setProposal(proposal);
        contract.setClient(client);
        contract.setFreelancer(proposal.getFreelancer());
        contract.setJob(proposal.getJob());
        contract.setTitle(request.getTitle());
        contract.setDescription(request.getDescription());
        contract.setTotalAmount(totalAmount);
        contract.setPlatformFee(platformFee);
        contract.setFreelancerEarnings(freelancerEarnings);
        contract.setStartDate(request.getStartDate());
        contract.setDeadline(request.getDeadline() != null ? request.getDeadline() : request.getDueDate());
        contract.setStatus(ContractStatus.ACTIVE);
        
        Contract savedContract = contractRepository.save(contract);
        
        // Create milestones if provided
        if (request.getMilestones() != null && !request.getMilestones().isEmpty()) {
            createMilestones(savedContract, request.getMilestones());
        } else {
            // Create a single milestone for the full amount
            createDefaultMilestone(savedContract);
        }
        
        // Create system message
        createSystemMessage(savedContract, client, "Contract created. Awaiting escrow funding.");
        
        return convertToDTO(savedContract);
    }
    
    // Get contract by ID
    public ContractResponseDTO getContractById(Long contractId, Long userId) {
        Contract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> new RuntimeException("Contract not found"));
        
        // Verify user is part of the contract
        if (!contract.getClient().getId().equals(userId) && 
            !contract.getFreelancer().getId().equals(userId)) {
            throw new AccessDeniedException("You don't have permission to view this contract");
        }
        
        return convertToDTO(contract);
    }
    
    // Get milestones for a contract
    public List<Milestone> getMilestones(Long contractId, Long userId) {
        Contract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> new RuntimeException("Contract not found"));
        if (!contract.getClient().getId().equals(userId) &&
            !contract.getFreelancer().getId().equals(userId)) {
            throw new AccessDeniedException("You don't have permission to view milestones for this contract");
        }
        return milestoneRepository.findByContractOrderBySequenceAsc(contract);
    }

    // Get contracts for current user
    public List<ContractResponseDTO> getMyContracts(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        List<Contract> contracts = contractRepository.findByClient(user);
        contracts.addAll(contractRepository.findByFreelancer(user));
        
        return contracts.stream()
                .distinct()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }
    
    // Get active contracts
    public List<ContractResponseDTO> getActiveContracts(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        List<Contract> contracts = contractRepository.findActiveContractsForUser(user);
        return contracts.stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }
    
    // Fund escrow (client action)
    public ContractResponseDTO fundEscrow(Long contractId, Long clientId) {
        Contract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> new RuntimeException("Contract not found"));
        
        // Verify client owns the contract
        if (!contract.getClient().getId().equals(clientId)) {
            throw new AccessDeniedException("Only the client can fund the escrow");
        }
        
        // Check if already funded
        if (Boolean.TRUE.equals(contract.getEscrowFunded())) {
            throw new RuntimeException("Escrow is already funded");
        }
        
        // Check contract status
        if (contract.getStatus() != ContractStatus.ACTIVE) {
            throw new RuntimeException("Cannot fund escrow for a non-active contract");
        }

        // Defense-in-depth: require a COMPLETED ESCROW_HOLD ledger entry
        LedgerEntry holdEntry = ledgerRepository.findByIdempotencyKey("escrow-hold-" + contractId)
                .orElseThrow(() -> new IllegalStateException("Escrow cannot be funded without a verified payment"));
        if (holdEntry.getStatus() != LedgerStatus.COMPLETED) {
            throw new IllegalStateException("Escrow payment is not completed");
        }

        contract.setEscrowFunded(true);
        contract.setEscrowFundedAt(LocalDateTime.now());
        contract.setAmountInEscrow(contract.getTotalAmount());

        List<Milestone> pendingMilestones = milestoneRepository.findByContractAndStatus(contract, MilestoneStatus.PENDING);
        for (Milestone m : pendingMilestones) {
            m.setStatus(MilestoneStatus.IN_PROGRESS);
        }
        milestoneRepository.saveAll(pendingMilestones);
        
        Contract savedContract = contractRepository.save(contract);
        
        // Create system messages
        createSystemMessage(savedContract, savedContract.getClient(), "Escrow funded by client. Work can begin.");
        createSystemMessage(savedContract, savedContract.getClient(), "Funds: ₹" + savedContract.getTotalAmount() + 
                              " (Freelancer earnings: ₹" + savedContract.getFreelancerEarnings() + 
                              ", Platform fee: ₹" + savedContract.getPlatformFee() + ")");
        
        return convertToDTO(savedContract);
    }

    // Fund escrow for a single milestone (called after verified payment)
    public ContractResponseDTO fundMilestoneEscrow(Long milestoneId, Long clientId) {
        Long contractId = milestoneRepository.findContractIdById(milestoneId)
                .orElseThrow(() -> new RuntimeException("Milestone not found"));
        Contract contract = contractRepository.findByIdForUpdate(contractId)
                .orElseThrow(() -> new RuntimeException("Contract not found"));
        Milestone milestone = milestoneRepository.findById(milestoneId)
                .orElseThrow(() -> new RuntimeException("Milestone not found"));

        if (!contract.getClient().getId().equals(clientId)) {
            throw new AccessDeniedException("Only the client can fund milestone escrow");
        }
        if (contract.getStatus() != ContractStatus.ACTIVE) {
            throw new RuntimeException("Cannot fund escrow for a non-active contract");
        }
        if (Boolean.TRUE.equals(milestone.getEscrowFunded())) {
            throw new RuntimeException("Milestone escrow is already funded");
        }
        if (milestone.getStatus() == MilestoneStatus.CANCELLED
                || milestone.getStatus() == MilestoneStatus.PAID
                || milestone.getStatus() == MilestoneStatus.COMPLETED) {
            throw new RuntimeException("Cannot fund escrow for milestone in status " + milestone.getStatus());
        }

        LedgerEntry holdEntry = ledgerRepository.findByIdempotencyKey("escrow-hold-m-" + milestoneId)
                .orElseThrow(() -> new IllegalStateException("Milestone escrow cannot be funded without a verified payment"));
        if (holdEntry.getStatus() != LedgerStatus.COMPLETED) {
            throw new IllegalStateException("Milestone escrow payment is not completed");
        }

        milestone.setEscrowFunded(true);
        milestone.setEscrowFundedAt(LocalDateTime.now());
        if (milestone.getStatus() == MilestoneStatus.PENDING) {
            milestone.setStatus(MilestoneStatus.IN_PROGRESS);
        }
        milestoneRepository.save(milestone);

        BigDecimal currentEscrow = contract.getAmountInEscrow() != null ? contract.getAmountInEscrow() : BigDecimal.ZERO;
        contract.setAmountInEscrow(currentEscrow.add(milestone.getAmount()));
        Contract savedContract = contractRepository.save(contract);

        createSystemMessage(savedContract, savedContract.getClient(),
                "Milestone escrow funded: " + milestone.getTitle() + " (₹" + milestone.getAmount() + ")");
        return convertToDTO(savedContract);
    }
    
    // Submit milestone for review (freelancer action)
    public ContractResponseDTO submitMilestone(Long milestoneId, Long freelancerId, String deliverables) {
        Milestone milestone = milestoneRepository.findById(milestoneId)
                .orElseThrow(() -> new RuntimeException("Milestone not found"));
        
        Contract contract = milestone.getContract();
        
        // Verify freelancer owns the contract
        if (!contract.getFreelancer().getId().equals(freelancerId)) {
            throw new AccessDeniedException("Only the freelancer can submit milestones");
        }
        if (contract.getStatus() != ContractStatus.ACTIVE) {
            throw new RuntimeException("Contract is not active");
        }
        if (!Boolean.TRUE.equals(milestone.getEscrowFunded()) && !Boolean.TRUE.equals(contract.getEscrowFunded())) {
            throw new RuntimeException("Escrow must be funded before submitting milestones");
        }
        
        // Check milestone status
        if (milestone.getStatus() != MilestoneStatus.IN_PROGRESS &&
            milestone.getStatus() != MilestoneStatus.REVISION_REQUESTED) {
            throw new RuntimeException("Milestone is not in progress");
        }
        
        milestone.setStatus(MilestoneStatus.SUBMITTED);
        milestone.setDeliverables(deliverables);
        
        milestoneRepository.save(milestone);
        
        // Create system message
        createSystemMessage(contract, contract.getFreelancer(), "Milestone submitted: " + milestone.getTitle() + 
                              " (₹" + milestone.getAmount() + ")");
        
        return convertToDTO(contract);
    }
    
    // Approve milestone (client action)
    public ContractResponseDTO approveMilestone(Long milestoneId, Long clientId, String feedback) {
        // Fetch contractId scalar first so the Milestone entity is read fresh after locking the Contract row
        Long contractId = milestoneRepository.findContractIdById(milestoneId)
                .orElseThrow(() -> new RuntimeException("Milestone not found"));
        Contract contract = contractRepository.findByIdForUpdate(contractId)
                .orElseThrow(() -> new RuntimeException("Contract not found"));
        Milestone milestone = milestoneRepository.findById(milestoneId)
                .orElseThrow(() -> new RuntimeException("Milestone not found"));

        // Verify client owns the contract
        if (!contract.getClient().getId().equals(clientId)) {
            throw new AccessDeniedException("Only the client can approve milestones");
        }
        if (contract.getStatus() != ContractStatus.ACTIVE) {
            throw new RuntimeException("Cannot approve milestones for a non-active contract");
        }
        if (!Boolean.TRUE.equals(milestone.getEscrowFunded()) && !Boolean.TRUE.equals(contract.getEscrowFunded())) {
            throw new RuntimeException("Escrow must be funded before approving milestones");
        }
        
        // Check milestone status
        if (milestone.getStatus() != MilestoneStatus.SUBMITTED) {
            throw new RuntimeException("Milestone is not submitted for review");
        }
        
        milestone.setStatus(MilestoneStatus.PAID);
        milestone.setClientFeedback(feedback);
        
        // Full gross leaves escrow; reconcile any 0.01 rounding drift on the final unpaid milestone
        BigDecimal grossAmount = milestone.getAmount();
        BigDecimal alreadyChargedFee = ledgerRepository.findByContractIdOrderByCreatedAtAsc(contract.getId()).stream()
                .filter(e -> e.getEntryType() == LedgerEntryType.PLATFORM_FEE && e.getStatus() == LedgerStatus.COMPLETED)
                .map(LedgerEntry::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal remainingFee = contract.getPlatformFee().subtract(alreadyChargedFee).max(BigDecimal.ZERO);
        boolean isFinalUnpaidMilestone = milestoneRepository.findByContract(contract).stream()
                .noneMatch(m -> !m.getId().equals(milestoneId)
                        && m.getStatus() != MilestoneStatus.PAID
                        && m.getStatus() != MilestoneStatus.COMPLETED
                        && m.getStatus() != MilestoneStatus.CANCELLED);
        BigDecimal feeAmount = isFinalUnpaidMilestone
                ? remainingFee.min(grossAmount)
                : grossAmount.multiply(new BigDecimal("0.10")).setScale(2, RoundingMode.HALF_UP).min(remainingFee);
        BigDecimal netAmount = grossAmount.subtract(feeAmount);

        BigDecimal currentPaid = contract.getAmountPaidToFreelancer() != null ? contract.getAmountPaidToFreelancer() : BigDecimal.ZERO;
        BigDecimal currentEscrow = contract.getAmountInEscrow() != null ? contract.getAmountInEscrow() : BigDecimal.ZERO;
        contract.setAmountPaidToFreelancer(currentPaid.add(netAmount));
        contract.setAmountInEscrow(currentEscrow.subtract(grossAmount).max(BigDecimal.ZERO));

        milestoneRepository.save(milestone);
        Contract savedContract = contractRepository.save(contract);

        recordMilestoneRelease(savedContract, milestone, netAmount, feeAmount);

        // Create system message
        createSystemMessage(savedContract, savedContract.getClient(), "Milestone approved: " + milestone.getTitle() +
                              " (₹" + netAmount + " released to freelancer, ₹" + feeAmount + " platform fee)");
        
        return convertToDTO(savedContract);
    }

    // Single source of truth for milestone release + platform fee ledger entries
    public void recordMilestoneRelease(Contract contract, Milestone milestone, BigDecimal netAmount, BigDecimal feeAmount) {
        String releaseKey = "milestone-release-" + milestone.getId();
        if (ledgerRepository.findByIdempotencyKey(releaseKey).isEmpty()) {
            LedgerEntry entry = new LedgerEntry();
            entry.setContract(contract);
            entry.setMilestone(milestone);
            entry.setUser(contract.getFreelancer());
            entry.setEntryType(LedgerEntryType.MILESTONE_RELEASE);
            entry.setAmount(netAmount);
            entry.setIdempotencyKey(releaseKey);
            entry.setStatus(LedgerStatus.COMPLETED);
            ledgerRepository.save(entry);
        }

        String feeKey = "platform-fee-" + milestone.getId();
        if (feeAmount != null && feeAmount.compareTo(BigDecimal.ZERO) > 0
                && ledgerRepository.findByIdempotencyKey(feeKey).isEmpty()) {
            LedgerEntry feeEntry = new LedgerEntry();
            feeEntry.setContract(contract);
            feeEntry.setMilestone(milestone);
            feeEntry.setUser(null);
            feeEntry.setEntryType(LedgerEntryType.PLATFORM_FEE);
            feeEntry.setAmount(feeAmount);
            feeEntry.setIdempotencyKey(feeKey);
            feeEntry.setStatus(LedgerStatus.COMPLETED);
            ledgerRepository.save(feeEntry);
        }
    }
    
    // Request revision (client action)
    public ContractResponseDTO requestRevision(Long milestoneId, Long clientId, String feedback) {
        Milestone milestone = milestoneRepository.findById(milestoneId)
                .orElseThrow(() -> new RuntimeException("Milestone not found"));
        
        Contract contract = milestone.getContract();
        
        // Verify client owns the contract
        if (!contract.getClient().getId().equals(clientId)) {
            throw new AccessDeniedException("Only the client can request revisions");
        }
        if (milestone.getStatus() != MilestoneStatus.SUBMITTED) {
            throw new RuntimeException("Can only request revision for a submitted milestone");
        }
        
        milestone.setStatus(MilestoneStatus.REVISION_REQUESTED);
        milestone.setClientFeedback(feedback);
        
        milestoneRepository.save(milestone);
        
        createSystemMessage(contract, contract.getClient(), "Revision requested for milestone: " + milestone.getTitle());
        
        return convertToDTO(contract);
    }
    
    // Complete contract (client action)
    public ContractResponseDTO completeContract(Long contractId, Long clientId, 
                                                Integer rating, String review) {
        Contract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> new RuntimeException("Contract not found"));
        
        // Verify client owns the contract
        if (!contract.getClient().getId().equals(clientId)) {
            throw new AccessDeniedException("Only the client can complete the contract");
        }
        if (contract.getStatus() != ContractStatus.ACTIVE) {
            throw new RuntimeException("Only active contracts can be completed");
        }
        if (rating != null && (rating < 1 || rating > 5)) {
            throw new RuntimeException("Rating must be between 1 and 5");
        }
        
        // Check if all non-cancelled milestones are completed
        List<Milestone> milestones = milestoneRepository.findByContract(contract);
        boolean allMilestonesCompleted = !milestones.isEmpty() && milestones.stream()
                .filter(m -> m.getStatus() != MilestoneStatus.CANCELLED)
                .allMatch(m -> m.getStatus() == MilestoneStatus.PAID ||
                              m.getStatus() == MilestoneStatus.COMPLETED);
        
        if (!allMilestonesCompleted) {
            throw new RuntimeException("Cannot complete contract with pending milestones");
        }
        
        contract.setStatus(ContractStatus.COMPLETED);
        contract.setCompletedAt(LocalDateTime.now());
        contract.setClientRating(rating);
        contract.setClientReview(review);
        
        // Update job status
        Job job = contract.getJob();
        job.setStatus(JobStatus.COMPLETED);
        jobRepository.save(job);
        
        Contract savedContract = contractRepository.save(contract);
        
        createSystemMessage(savedContract, savedContract.getClient(), "Contract completed successfully!");
        
        return convertToDTO(savedContract);
    }
    
    // Submit review (freelancer action)
    public ContractResponseDTO submitReview(Long contractId, Long freelancerId, 
                                            Integer rating, String review) {
        Contract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> new RuntimeException("Contract not found"));
        
        // Verify freelancer owns the contract
        if (!contract.getFreelancer().getId().equals(freelancerId)) {
            throw new AccessDeniedException("Only the freelancer can submit review");
        }
        if (contract.getStatus() != ContractStatus.COMPLETED) {
            throw new RuntimeException("Can only review a completed contract");
        }
        if (rating == null || rating < 1 || rating > 5) {
            throw new RuntimeException("Rating must be between 1 and 5");
        }
        
        contract.setFreelancerRating(rating);
        contract.setFreelancerReview(review);
        
        Contract savedContract = contractRepository.save(contract);
        
        return convertToDTO(savedContract);
    }
    
    // Send message in contract
    public void sendMessage(Long contractId, Long userId, String message) {
        Contract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> new RuntimeException("Contract not found"));
        
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        // Verify user is part of the contract
        if (!contract.getClient().getId().equals(userId) && 
            !contract.getFreelancer().getId().equals(userId)) {
            throw new AccessDeniedException("You cannot send messages in this contract");
        }
        
        ContractMessage contractMessage = new ContractMessage();
        contractMessage.setContract(contract);
        contractMessage.setSender(user);
        contractMessage.setMessage(message);
        
        ContractMessage saved = messageRepository.save(contractMessage);
        messagingTemplate.convertAndSend("/topic/contracts/" + contractId + "/messages", saved);
    }
    
    // Get contract messages
    public List<ContractMessage> getMessages(Long contractId, Long userId) {
        Contract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> new RuntimeException("Contract not found"));
        
        // Verify user is part of the contract
        if (!contract.getClient().getId().equals(userId) && 
            !contract.getFreelancer().getId().equals(userId)) {
            throw new AccessDeniedException("You cannot view messages for this contract");
        }
        
        return messageRepository.findByContractOrderBySendAtAsc(contract);
    }

    // Raise dispute (client or freelancer on ACTIVE contract)
    public ContractResponseDTO raiseDispute(Long contractId, Long userId, String reason) {
        Contract contract = contractRepository.findByIdForUpdate(contractId)
                .orElseThrow(() -> new RuntimeException("Contract not found"));
        if (!contract.getClient().getId().equals(userId) &&
            !contract.getFreelancer().getId().equals(userId)) {
            throw new AccessDeniedException("Only contract participants can raise a dispute");
        }
        if (contract.getStatus() != ContractStatus.ACTIVE) {
            throw new RuntimeException("Only active contracts can be disputed");
        }
        contract.setStatus(ContractStatus.DISPUTED);
        contract.setCancellationReason(reason);
        Contract saved = contractRepository.save(contract);
        User sender = contract.getClient().getId().equals(userId) ? contract.getClient() : contract.getFreelancer();
        createSystemMessage(saved, sender, "Dispute raised: " + (reason != null ? reason : "No reason provided"));
        return convertToDTO(saved);
    }

    // Cancel a single milestone (CLIENT owner or ADMIN) with ledger-capped refund
    public ContractResponseDTO cancelMilestone(Long milestoneId, Long userId, boolean isAdmin, String reason) {
        Long contractId = milestoneRepository.findContractIdById(milestoneId)
                .orElseThrow(() -> new RuntimeException("Milestone not found"));
        Contract contract = contractRepository.findByIdForUpdate(contractId)
                .orElseThrow(() -> new RuntimeException("Contract not found"));
        Milestone milestone = milestoneRepository.findById(milestoneId)
                .orElseThrow(() -> new RuntimeException("Milestone not found"));

        if (!isAdmin && !contract.getClient().getId().equals(userId)) {
            throw new AccessDeniedException("Only the contract client or admin can cancel a milestone");
        }
        if (contract.getStatus() != ContractStatus.ACTIVE && contract.getStatus() != ContractStatus.DISPUTED) {
            throw new RuntimeException("Cannot cancel milestone on a non-active contract");
        }
        if (milestone.getStatus() != MilestoneStatus.PENDING && milestone.getStatus() != MilestoneStatus.IN_PROGRESS) {
            throw new RuntimeException("Only PENDING or IN_PROGRESS milestones can be cancelled");
        }

        milestone.setStatus(MilestoneStatus.CANCELLED);
        milestone.setCancelledAt(LocalDateTime.now());
        milestone.setClientFeedback(reason);
        milestoneRepository.save(milestone);

        BigDecimal refundAmount = BigDecimal.ZERO;
        boolean funded = Boolean.TRUE.equals(milestone.getEscrowFunded()) || Boolean.TRUE.equals(contract.getEscrowFunded());
        if (funded) {
            BigDecimal refundableCeiling = Boolean.TRUE.equals(milestone.getEscrowFunded())
                    ? computeMilestoneLedgerRefundable(milestoneId)
                    : computeLedgerRefundable(contractId);
            BigDecimal currentEscrow = contract.getAmountInEscrow() != null ? contract.getAmountInEscrow() : BigDecimal.ZERO;
            refundAmount = milestone.getAmount().min(currentEscrow).min(refundableCeiling).max(BigDecimal.ZERO);

            String refundKey = "milestone-refund-" + milestoneId;
            if (refundAmount.compareTo(BigDecimal.ZERO) > 0
                    && ledgerRepository.findByIdempotencyKey(refundKey).isEmpty()) {
                LedgerEntry refund = new LedgerEntry();
                refund.setContract(contract);
                refund.setMilestone(milestone);
                refund.setUser(contract.getClient());
                refund.setEntryType(LedgerEntryType.REFUND);
                refund.setAmount(refundAmount);
                refund.setIdempotencyKey(refundKey);
                refund.setStatus(LedgerStatus.COMPLETED);
                ledgerRepository.save(refund);
            }
            contract.setAmountInEscrow(currentEscrow.subtract(refundAmount).max(BigDecimal.ZERO));
            contractRepository.save(contract);
        }

        User sender = isAdmin ? contract.getClient() : contract.getClient();
        createSystemMessage(contract, sender,
                "Milestone cancelled: " + milestone.getTitle() + " (₹" + refundAmount + " refunded)"
                        + (reason != null && !reason.isBlank() ? " — " + reason : ""));
        return convertToDTO(contract);
    }

    // Resolve dispute (ADMIN only)
    public ContractResponseDTO resolveDispute(Long contractId, ContractStatus resolution, String notes) {
        Contract contract = contractRepository.findByIdForUpdate(contractId)
                .orElseThrow(() -> new RuntimeException("Contract not found"));
        if (contract.getStatus() != ContractStatus.DISPUTED) {
            throw new RuntimeException("Contract is not in DISPUTED status");
        }
        if (resolution != ContractStatus.ACTIVE && resolution != ContractStatus.COMPLETED && resolution != ContractStatus.CANCELLED) {
            throw new RuntimeException("Invalid dispute resolution status");
        }
        contract.setStatus(resolution);
        if (resolution == ContractStatus.CANCELLED) {
            contract.setCancelledAt(LocalDateTime.now());
            contract.setCancellationReason(notes);
            if (contract.getAmountInEscrow() != null
                    && contract.getAmountInEscrow().compareTo(BigDecimal.ZERO) > 0) {
                BigDecimal ledgerRefundable = computeLedgerRefundable(contractId);
                BigDecimal refundAmount = contract.getAmountInEscrow().min(ledgerRefundable).max(BigDecimal.ZERO);
                String refundKey = "dispute-refund-" + contractId;
                if (refundAmount.compareTo(BigDecimal.ZERO) > 0
                        && ledgerRepository.findByIdempotencyKey(refundKey).isEmpty()) {
                    LedgerEntry refund = new LedgerEntry();
                    refund.setContract(contract);
                    refund.setUser(contract.getClient());
                    refund.setEntryType(LedgerEntryType.REFUND);
                    refund.setAmount(refundAmount);
                    refund.setIdempotencyKey(refundKey);
                    refund.setStatus(LedgerStatus.COMPLETED);
                    ledgerRepository.save(refund);
                }
                contract.setAmountInEscrow(BigDecimal.ZERO);
            }
        } else if (resolution == ContractStatus.COMPLETED) {
            contract.setCompletedAt(LocalDateTime.now());
        }
        Contract saved = contractRepository.save(contract);
        createSystemMessage(saved, saved.getClient(), "Dispute resolved by admin (" + resolution + "): " + (notes != null ? notes : ""));
        return convertToDTO(saved);
    }

    private BigDecimal computeMilestoneLedgerRefundable(Long milestoneId) {
        List<LedgerEntry> completed = ledgerRepository.findByMilestoneIdOrderByCreatedAtAsc(milestoneId).stream()
                .filter(e -> e.getStatus() == LedgerStatus.COMPLETED)
                .toList();
        BigDecimal held = sumLedgerType(completed, LedgerEntryType.ESCROW_HOLD);
        BigDecimal released = sumLedgerType(completed, LedgerEntryType.MILESTONE_RELEASE);
        BigDecimal fees = sumLedgerType(completed, LedgerEntryType.PLATFORM_FEE);
        BigDecimal refunded = sumLedgerType(completed, LedgerEntryType.REFUND);
        return held.subtract(released).subtract(fees).subtract(refunded).max(BigDecimal.ZERO);
    }

    private BigDecimal computeLedgerRefundable(Long contractId) {
        List<LedgerEntry> completed = ledgerRepository.findByContractIdOrderByCreatedAtAsc(contractId).stream()
                .filter(e -> e.getStatus() == LedgerStatus.COMPLETED)
                .toList();
        BigDecimal held = sumLedgerType(completed, LedgerEntryType.ESCROW_HOLD);
        BigDecimal released = sumLedgerType(completed, LedgerEntryType.MILESTONE_RELEASE);
        BigDecimal fees = sumLedgerType(completed, LedgerEntryType.PLATFORM_FEE);
        BigDecimal refunded = sumLedgerType(completed, LedgerEntryType.REFUND);
        return held.subtract(released).subtract(fees).subtract(refunded).max(BigDecimal.ZERO);
    }

    private BigDecimal sumLedgerType(List<LedgerEntry> entries, LedgerEntryType type) {
        return entries.stream()
                .filter(e -> e.getEntryType() == type)
                .map(LedgerEntry::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
    
    // Helper methods
    private void createMilestones(Contract contract, List<MilestoneRequestDTO> milestoneRequests) {
        BigDecimal total = BigDecimal.ZERO;
        
        for (MilestoneRequestDTO request : milestoneRequests) {
            Milestone milestone = new Milestone();
            milestone.setContract(contract);
            milestone.setTitle(request.getTitle());
            milestone.setDescription(request.getDescription());
            milestone.setAmount(request.getAmount());
            milestone.setDueDate(request.getDueDate());
            milestone.setDeliverables(request.getDeliverable());
            milestone.setSequence(request.getSequence());
            milestone.setStatus(MilestoneStatus.PENDING);
            
            milestoneRepository.save(milestone);
            total = total.add(request.getAmount());
        }
        
        // Verify milestone total equals contract total
        if (total.compareTo(contract.getTotalAmount()) != 0) {
            throw new RuntimeException("Milestone total must equal contract total");
        }
    }
    
    private void createDefaultMilestone(Contract contract) {
        Milestone milestone = new Milestone();
        milestone.setContract(contract);
        milestone.setTitle("Complete Project");
        milestone.setDescription("Complete all project deliverables");
        milestone.setAmount(contract.getTotalAmount());
        milestone.setDueDate(contract.getDeadline());
        milestone.setSequence(1);
        milestone.setStatus(MilestoneStatus.PENDING);
        
        milestoneRepository.save(milestone);
    }
    
    private void createSystemMessage(Contract contract, User sender, String message) {
        ContractMessage systemMessage = new ContractMessage();
        systemMessage.setContract(contract);
        systemMessage.setSender(sender);
        systemMessage.setMessage(message);
        systemMessage.setType(MessageType.SYSTEM);
        
        messageRepository.save(systemMessage);
    }
    
    private ContractResponseDTO convertToDTO(Contract contract) {
        ContractResponseDTO dto = new ContractResponseDTO();
        dto.setId(contract.getId());
        dto.setProposalId(contract.getProposal().getId());
        dto.setJobId(contract.getJob().getId());
        dto.setJobTitle(contract.getJob().getTitle());
        dto.setClientId(contract.getClient().getId());
        dto.setClientName(contract.getClient().getName());
        dto.setFreelancerId(contract.getFreelancer().getId());
        dto.setFreelancerName(contract.getFreelancer().getName());
        dto.setTitle(contract.getTitle());
        dto.setDescription(contract.getDescription());
        dto.setStatus(contract.getStatus());
        dto.setTotalAmount(contract.getTotalAmount());
        dto.setPlatformFee(contract.getPlatformFee());
        dto.setFreelancerEarnings(contract.getFreelancerEarnings());
        dto.setStartDate(contract.getStartDate());
        dto.setEndDate(contract.getEndDate());
        dto.setDeadline(contract.getDeadline());
        dto.setCreatedAt(contract.getCreatedAt());
        dto.setEscrowFunded(contract.getEscrowFunded());
        dto.setAmountPaidToFreelancer(contract.getAmountPaidToFreelancer());
        dto.setAmountInEscrow(contract.getAmountInEscrow());
        dto.setClientRating(contract.getClientRating());
        dto.setFreelancerRating(contract.getFreelancerRating());
        dto.setClientReview(contract.getClientReview());
        dto.setFreelancerReview(contract.getFreelancerReview());
        
        return dto;
    }
}