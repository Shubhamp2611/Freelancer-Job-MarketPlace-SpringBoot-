package com.marketplace.admin;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.marketplace.contract.ContractRepository;
import com.marketplace.contract.ContractResponseDTO;
import com.marketplace.contract.ContractService;
import com.marketplace.contract.ContractStatus;
import com.marketplace.job.JobRepository;
import com.marketplace.job.JobStatus;
import com.marketplace.proposal.ProposalRepository;
import com.marketplace.user.UserProfileDTO;
import com.marketplace.user.UserRepository;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final UserRepository userRepository;
    private final JobRepository jobRepository;
    private final ProposalRepository proposalRepository;
    private final ContractRepository contractRepository;
    private final ContractService contractService;

    public AdminController(UserRepository userRepository,
                           JobRepository jobRepository,
                           ProposalRepository proposalRepository,
                           ContractRepository contractRepository,
                           ContractService contractService) {
        this.userRepository = userRepository;
        this.jobRepository = jobRepository;
        this.proposalRepository = proposalRepository;
        this.contractRepository = contractRepository;
        this.contractService = contractService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<Map<String, Object>> getDashboardStats() {
        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalUsers", userRepository.count());
        stats.put("totalJobs", jobRepository.count());
        stats.put("openJobs", jobRepository.countByStatus(JobStatus.OPEN));
        stats.put("totalProposals", proposalRepository.count());
        stats.put("totalContracts", contractRepository.count());
        stats.put("activeContracts", contractRepository.countByStatus(ContractStatus.ACTIVE));
        return ResponseEntity.ok(stats);
    }

    @GetMapping("/financials")
    public ResponseEntity<Map<String, Object>> getFinancialReport() {
        BigDecimal totalValue = contractRepository.sumTotalContractValue();
        long fundedCount = contractRepository.countByEscrowFundedTrue();
        long completedCount = contractRepository.countByStatus(ContractStatus.COMPLETED);

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("totalContractValue", totalValue != null ? totalValue : BigDecimal.ZERO);
        report.put("escrowFundedCount", fundedCount);
        report.put("completedContracts", completedCount);
        return ResponseEntity.ok(report);
    }

    @GetMapping("/users")
    public ResponseEntity<List<UserProfileDTO>> getUsers() {
        return ResponseEntity.ok(
                userRepository.findAll().stream()
                        .map(UserProfileDTO::from)
                        .toList()
        );
    }

    @PutMapping("/contracts/{contractId}/resolve-dispute")
    public ResponseEntity<ContractResponseDTO> resolveDispute(
            @PathVariable Long contractId,
            @RequestParam ContractStatus resolution,
            @RequestParam(required = false) String notes) {
        return ResponseEntity.ok(contractService.resolveDispute(contractId, resolution, notes));
    }
}
