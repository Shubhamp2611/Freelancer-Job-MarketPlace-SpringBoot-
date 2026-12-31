package com.marketplace.contract;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class ContractMessageBroadcaster {

    private final SimpMessagingTemplate messagingTemplate;

    public ContractMessageBroadcaster(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    // Broadcast only after DB commit so rolled-back transactions never emit ghost chat messages
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onMessageSaved(ContractMessageEvent event) {
        messagingTemplate.convertAndSend(
                "/topic/contracts/" + event.contractId() + "/messages",
                event.message());
    }
}
