CREATE TABLE ledger_entries (
    id BIGINT NOT NULL AUTO_INCREMENT,
    contract_id BIGINT NOT NULL,
    milestone_id BIGINT,
    user_id BIGINT,
    entry_type ENUM('ESCROW_HOLD','MILESTONE_RELEASE','PLATFORM_FEE','WITHDRAWAL','REFUND') NOT NULL,
    amount DECIMAL(38, 2) NOT NULL,
    idempotency_key VARCHAR(255) NOT NULL,
    provider_reference VARCHAR(255),
    status ENUM('PENDING','COMPLETED','FAILED') NOT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_ledger_idempotency (idempotency_key),
    CONSTRAINT fk_ledger_contract FOREIGN KEY (contract_id) REFERENCES contracts (id),
    CONSTRAINT fk_ledger_milestone FOREIGN KEY (milestone_id) REFERENCES milestones (id),
    CONSTRAINT fk_ledger_user FOREIGN KEY (user_id) REFERENCES user (id)
);
