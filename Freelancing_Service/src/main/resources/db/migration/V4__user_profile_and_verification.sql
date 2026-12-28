ALTER TABLE user
    ADD COLUMN profile_picture_url VARCHAR(512),
    ADD COLUMN email_verified BIT(1) NOT NULL DEFAULT 0;

CREATE TABLE email_verification_tokens (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    token VARCHAR(255) NOT NULL,
    expiry_date DATETIME(6) NOT NULL,
    used BIT(1) NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uk_email_verification_token (token),
    CONSTRAINT fk_email_verification_user FOREIGN KEY (user_id) REFERENCES user (id)
);
