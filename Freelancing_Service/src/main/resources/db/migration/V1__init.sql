CREATE TABLE user (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('CLIENT','FREELANCER','ADMIN','USER') NOT NULL,
    created_at DATETIME(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_user_email (email)
);

CREATE TABLE refresh_token (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    token VARCHAR(255) NOT NULL,
    expiry_date DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_refresh_token_token (token),
    CONSTRAINT fk_refresh_token_user FOREIGN KEY (user_id) REFERENCES user (id)
);

CREATE TABLE job (
    id BIGINT NOT NULL AUTO_INCREMENT,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    status ENUM('OPEN','IN_PROGRESS','COMPLETED','CANCELLED','EXPIRED') NOT NULL,
    type ENUM('FIXED_PRICE','HOURLY','PART_TIME','FULL_TIME','CONTRACT') NOT NULL,
    budget DECIMAL(38, 2) NOT NULL,
    estimated_duration INT NOT NULL,
    freelancer_id BIGINT,
    client_id BIGINT NOT NULL,
    skills_required VARCHAR(255),
    created_at DATETIME(6) NOT NULL,
    deadline DATETIME(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_job_freelancer FOREIGN KEY (freelancer_id) REFERENCES user (id),
    CONSTRAINT fk_job_client FOREIGN KEY (client_id) REFERENCES user (id)
);

CREATE TABLE proposals (
    id BIGINT NOT NULL AUTO_INCREMENT,
    job_id BIGINT NOT NULL,
    freelancer_id BIGINT NOT NULL,
    cover_letter TEXT NOT NULL,
    proposed_price DECIMAL(38, 2) NOT NULL,
    estimated_days INT NOT NULL,
    status ENUM('PENDING','ACCEPTED','REJECTED','WITHDRAWN','EXPIRED') NOT NULL,
    submitted_at DATETIME(6) NOT NULL,
    responded_at DATETIME(6),
    client_message VARCHAR(255),
    PRIMARY KEY (id),
    CONSTRAINT fk_proposals_job FOREIGN KEY (job_id) REFERENCES job (id),
    CONSTRAINT fk_proposals_freelancer FOREIGN KEY (freelancer_id) REFERENCES user (id)
);

CREATE TABLE contracts (
    id BIGINT NOT NULL AUTO_INCREMENT,
    proposal_id BIGINT NOT NULL,
    client_id BIGINT NOT NULL,
    freelancer_id BIGINT NOT NULL,
    job_id BIGINT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    status ENUM('DRAFT','ACTIVE','COMPLETED','CANCELLED','DISPUTED','ON_HOLD','TERMINATED') NOT NULL,
    total_amount DECIMAL(38, 2) NOT NULL,
    platform_fee DECIMAL(38, 2) NOT NULL,
    freelancer_earnings DECIMAL(38, 2) NOT NULL,
    start_date DATETIME(6) NOT NULL,
    end_date DATETIME(6),
    deadline DATETIME(6),
    created_at DATETIME(6) NOT NULL,
    completed_at DATETIME(6),
    cancelled_at DATETIME(6),
    cancellation_reason TEXT,
    client_rating INT,
    freelancer_rating INT,
    client_review TEXT,
    freelancer_review TEXT,
    escrow_funded BIT(1) NOT NULL,
    escrow_funded_at DATETIME(6),
    amount_paid_to_freelancer DECIMAL(38, 2),
    amount_in_escrow DECIMAL(38, 2),
    protection_period INT NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_contracts_proposal (proposal_id),
    UNIQUE KEY uk_contracts_job (job_id),
    CONSTRAINT fk_contracts_proposal FOREIGN KEY (proposal_id) REFERENCES proposals (id),
    CONSTRAINT fk_contracts_client FOREIGN KEY (client_id) REFERENCES user (id),
    CONSTRAINT fk_contracts_freelancer FOREIGN KEY (freelancer_id) REFERENCES user (id),
    CONSTRAINT fk_contracts_job FOREIGN KEY (job_id) REFERENCES job (id)
);

CREATE TABLE milestones (
    id BIGINT NOT NULL AUTO_INCREMENT,
    contract_id BIGINT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    amount DECIMAL(38, 2) NOT NULL,
    status ENUM('PENDING','IN_PROGRESS','SUBMITTED','REVISION_REQUESTED','APPROVED','COMPLETED','PAID','CANCELLED') NOT NULL,
    due_date DATETIME(6) NOT NULL,
    completed_at DATETIME(6),
    paid_at DATETIME(6),
    deliverables TEXT,
    client_feedback TEXT,
    sequence INT NOT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_milestones_contract FOREIGN KEY (contract_id) REFERENCES contracts (id)
);

CREATE TABLE contract_messages (
    id BIGINT NOT NULL AUTO_INCREMENT,
    contract_id BIGINT NOT NULL,
    sender_id BIGINT NOT NULL,
    message TEXT NOT NULL,
    send_at DATETIME(6) NOT NULL,
    is_read BIT(1),
    read_at DATETIME(6),
    attachment_url VARCHAR(255),
    attachment_name VARCHAR(255),
    type ENUM('TEXT','FILE','SYSTEM','MILESTONE_UPDATE','PAYMENT_UPDATE'),
    PRIMARY KEY (id),
    CONSTRAINT fk_contract_messages_contract FOREIGN KEY (contract_id) REFERENCES contracts (id),
    CONSTRAINT fk_contract_messages_sender FOREIGN KEY (sender_id) REFERENCES user (id)
);
