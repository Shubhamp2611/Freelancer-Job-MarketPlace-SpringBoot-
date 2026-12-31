ALTER TABLE milestones
    ADD COLUMN escrow_funded BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN escrow_funded_at TIMESTAMP(6),
    ADD COLUMN cancelled_at TIMESTAMP(6);

CREATE UNIQUE INDEX uq_one_accepted_per_job
    ON proposals (job_id)
    WHERE status = 'ACCEPTED';
