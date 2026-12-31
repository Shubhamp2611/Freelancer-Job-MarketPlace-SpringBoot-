package com.marketplace.outbox;

import java.time.Instant;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface OutboxEventRepository extends JpaRepository<OutboxEvent, Long> {
    List<OutboxEvent> findTop50ByStatusAndNextAttemptAtBeforeOrderByCreatedAtAsc(String status, Instant now);
    List<OutboxEvent> findByRecipientOrderByCreatedAtDesc(String recipient);
}
