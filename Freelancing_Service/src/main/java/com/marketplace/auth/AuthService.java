package com.marketplace.auth;

import jakarta.transaction.Transactional;  // Add this import
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import java.util.UUID;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.marketplace.outbox.OutboxEvent;
import com.marketplace.outbox.OutboxEventRepository;
import com.marketplace.security.JwtUtil;
import com.marketplace.user.Role;
import com.marketplace.user.User;
import com.marketplace.user.UserRepository;

@Service
@Transactional  // Add this annotation
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final EmailVerificationTokenRepository emailVerificationTokenRepository;
    private final OutboxEventRepository outboxEventRepository;

    private final long REFRESH_TOKEN_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       JwtUtil jwtUtil,
                       RefreshTokenRepository refreshTokenRepository,
                       PasswordResetTokenRepository passwordResetTokenRepository,
                       EmailVerificationTokenRepository emailVerificationTokenRepository,
                       OutboxEventRepository outboxEventRepository) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
        this.emailVerificationTokenRepository = emailVerificationTokenRepository;
        this.outboxEventRepository = outboxEventRepository;
    }

    @Transactional  // Add to each method
    public AuthResponse register(RegistrationRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already registered");
        }

        Role requestedRole = request.getRole();
        if (requestedRole == Role.ADMIN) {
            throw new RuntimeException("Cannot self-register as ADMIN");
        }
        if (requestedRole != Role.CLIENT && requestedRole != Role.FREELANCER) {
            throw new RuntimeException("Role must be CLIENT or FREELANCER");
        }

        User user = new User();
        user.setName(request.getName());
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(requestedRole);

        userRepository.save(user);

        EmailVerificationToken verification = new EmailVerificationToken();
        verification.setUser(user);
        verification.setToken(UUID.randomUUID().toString());
        verification.setExpiryDate(Instant.now().plusMillis(24 * 60 * 60 * 1000L));
        emailVerificationTokenRepository.save(verification);

        enqueueOutbox("EMAIL_VERIFICATION", user.getEmail(), "Verify your email address",
                "verificationToken=" + verification.getToken());

        return generateTokens(user);
    }

    @Transactional  // Add to each method
    public AuthResponse login(AuthRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Invalid email or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new RuntimeException("Invalid email or password");
        }

        return generateTokens(user);
    }

    @Transactional  // Add to each method
    public AuthResponse refreshToken(String refreshToken) {
        String raw = refreshToken != null ? refreshToken.trim() : "";
        RefreshToken tokenEntity = refreshTokenRepository.findByToken(sha256Hex(raw))
                .orElseThrow(() -> new RuntimeException("Refresh token not found"));

        if (tokenEntity.getExpiryDate().isBefore(Instant.now())) {
            refreshTokenRepository.delete(tokenEntity);
            throw new RuntimeException("Refresh token expired");
        }

        // Rotate refresh token on every use so stolen tokens cannot be reused indefinitely
        User user = tokenEntity.getUser();
        refreshTokenRepository.delete(tokenEntity);
        return generateTokens(user);
    }

    @Transactional  // Add to each method
    private AuthResponse generateTokens(User user) {
        String accessToken = jwtUtil.generateToken(user.getEmail());
        String rawRefreshToken = UUID.randomUUID().toString();

        // Store only SHA-256 hash so a read-only DB leak cannot hijack live sessions;
        // keep existing rows so multiple devices can stay logged in simultaneously.
        RefreshToken refreshToken = new RefreshToken();
        refreshToken.setUser(user);
        refreshToken.setToken(sha256Hex(rawRefreshToken));
        refreshToken.setExpiryDate(Instant.now().plusMillis(REFRESH_TOKEN_DURATION_MS));
        refreshTokenRepository.save(refreshToken);

        return new AuthResponse(accessToken, rawRefreshToken, user.getEmail());
    }

    public static String sha256Hex(String value) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(md.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    private void enqueueOutbox(String eventType, String recipient, String subject, String payload) {
        OutboxEvent event = new OutboxEvent();
        event.setEventType(eventType);
        event.setRecipient(recipient);
        event.setSubject(subject);
        event.setPayload(payload);
        outboxEventRepository.save(event);
    }

    public String createPasswordResetToken(String email) {
        return userRepository.findByEmail(email)
                .map(user -> {
                    PasswordResetToken resetToken = new PasswordResetToken();
                    resetToken.setUser(user);
                    resetToken.setToken(UUID.randomUUID().toString());
                    resetToken.setExpiryDate(Instant.now().plusMillis(30 * 60 * 1000L)); // 30 minutes
                    passwordResetTokenRepository.save(resetToken);
                    enqueueOutbox("PASSWORD_RESET", user.getEmail(), "Reset your password",
                            "resetToken=" + resetToken.getToken());
                    return resetToken.getToken();
                })
                .orElse(null); // Avoid revealing whether the account exists
    }

    public void resetPassword(String token, String newPassword) {
        if (newPassword == null || newPassword.length() < 8) {
            throw new RuntimeException("Password must be at least 8 characters");
        }
        PasswordResetToken resetToken = passwordResetTokenRepository.findByToken(token)
                .orElseThrow(() -> new RuntimeException("Invalid reset token"));
        if (resetToken.isUsed() || resetToken.getExpiryDate().isBefore(Instant.now())) {
            throw new RuntimeException("Reset token is expired or already used");
        }
        User user = resetToken.getUser();
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        resetToken.setUsed(true);
        passwordResetTokenRepository.save(resetToken);
    }

    public void verifyEmail(String token) {
        EmailVerificationToken verification = emailVerificationTokenRepository.findByToken(token)
                .orElseThrow(() -> new RuntimeException("Invalid verification token"));
        if (verification.isUsed() || verification.getExpiryDate().isBefore(Instant.now())) {
            throw new RuntimeException("Verification token is expired or already used");
        }
        User user = verification.getUser();
        user.setEmailVerified(true);
        userRepository.save(user);
        verification.setUsed(true);
        emailVerificationTokenRepository.save(verification);
    }
}