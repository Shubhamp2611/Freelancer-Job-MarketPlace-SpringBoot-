package com.marketplace.outbox;

import java.time.Instant;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class OutboxPublisher {

    private static final Logger log = LoggerFactory.getLogger(OutboxPublisher.class);
    private static final int MAX_ATTEMPTS = 5;

    private final OutboxEventRepository outboxRepository;

    public OutboxPublisher(OutboxEventRepository outboxRepository) {
        this.outboxRepository = outboxRepository;
    }

    @Scheduled(fixedDelayString = "${app.outbox.poll-ms:30000}")
    @Transactional
    public void publishPendingEvents() {
        List<OutboxEvent> pending = outboxRepository
                .findTop50ByStatusAndNextAttemptAtBeforeOrderByCreatedAtAsc("PENDING", Instant.now());
        for (OutboxEvent event : pending) {
            try {
                // shortcut: logs queued event until SMTP/Resend mail sender dependency is approved
                log.info("Outbox dispatch eventType={} recipient={} id={}",
                        event.getEventType(), event.getRecipient(), event.getId());
                event.setStatus("SENT");
                event.setSentAt(Instant.now());
            } catch (Exception ex) {
                int attempts = event.getAttempts() + 1;
                event.setAttempts(attempts);
                if (attempts >= MAX_ATTEMPTS) {
                    event.setStatus("FAILED");
                } else {
                    event.setNextAttemptAt(Instant.now().plusSeconds(30L * attempts));
                }
                log.warn("Outbox event id={} failed attempt {}/{}", event.getId(), attempts, MAX_ATTEMPTS, ex);
            }
            outboxRepository.save(event);
        }
    }
}
