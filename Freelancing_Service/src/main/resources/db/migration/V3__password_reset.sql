CREATE TABLE password_reset_tokens (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    token VARCHAR(255) NOT NULL,
    expiry_date DATETIME(6) NOT NULL,
    used BIT(1) NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uk_password_reset_token (token),
    CONSTRAINT fk_password_reset_user FOREIGN KEY (user_id) REFERENCES user (id)
);
