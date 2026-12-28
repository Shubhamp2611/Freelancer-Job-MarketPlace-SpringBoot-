package com.marketplace.admin;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.marketplace.contract.Contract;
import com.marketplace.contract.ContractRepository;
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

    public AdminController(UserRepository userRepository,
                           JobRepository jobRepository,
                           ProposalRepository proposalRepository,
                           ContractRepository contractRepository) {
        this.userRepository = userRepository;
        this.jobRepository = jobRepository;
        this.proposalRepository = proposalRepository;
        this.contractRepository = contractRepository;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<Map<String, Object>> getDashboardStats() {
        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalUsers", userRepository.count());
        stats.put("totalJobs", jobRepository.count());
        stats.put("openJobs", jobRepository.findByStatus(JobStatus.OPEN).size());
        stats.put("totalProposals", proposalRepository.count());
        stats.put("totalContracts", contractRepository.count());
        stats.put("activeContracts", contractRepository.findByStatus(ContractStatus.ACTIVE).size());
        return ResponseEntity.ok(stats);
    }

    @GetMapping("/financials")
    public ResponseEntity<Map<String, Object>> getFinancialReport() {
        List<Contract> contracts = contractRepository.findAll();
        BigDecimal totalValue = contracts.stream()
                .map(c -> c.getTotalAmount() != null ? c.getTotalAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long fundedCount = contracts.stream().filter(c -> Boolean.TRUE.equals(c.getEscrowFunded())).count();
        long completedCount = contracts.stream().filter(c -> c.getStatus() == ContractStatus.COMPLETED).count();

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("totalContractValue", totalValue);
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
}
