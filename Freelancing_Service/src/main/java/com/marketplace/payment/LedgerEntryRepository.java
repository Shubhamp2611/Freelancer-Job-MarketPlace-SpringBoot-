package com.marketplace.payment;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface LedgerEntryRepository extends JpaRepository<LedgerEntry, Long> {
    Optional<LedgerEntry> findByIdempotencyKey(String idempotencyKey);
    Optional<LedgerEntry> findByProviderReference(String providerReference);
    List<LedgerEntry> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<LedgerEntry> findByContractIdOrderByCreatedAtAsc(Long contractId);
    List<LedgerEntry> findByMilestoneIdOrderByCreatedAtAsc(Long milestoneId);
}
