package com.marketplace.auth;

import jakarta.transaction.Transactional;  // Add this import
import java.time.Instant;
import java.util.UUID;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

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

    private final long REFRESH_TOKEN_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       JwtUtil jwtUtil,
                       RefreshTokenRepository refreshTokenRepository,
                       PasswordResetTokenRepository passwordResetTokenRepository,
                       EmailVerificationTokenRepository emailVerificationTokenRepository) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
        this.emailVerificationTokenRepository = emailVerificationTokenRepository;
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

        return generateTokens(user);
    }

    @Transactional  // Add to each method
    public AuthResponse login(AuthRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new RuntimeException("Invalid password");
        }

        return generateTokens(user);
    }

    @Transactional  // Add to each method
    public AuthResponse refreshToken(String refreshToken) {
        RefreshToken tokenEntity = refreshTokenRepository.findByToken(refreshToken)
                .orElseThrow(() -> new RuntimeException("Refresh token not found"));

        if (tokenEntity.getExpiryDate().isBefore(Instant.now())) {
            refreshTokenRepository.delete(tokenEntity);
            throw new RuntimeException("Refresh token expired");
        }

        String newAccessToken = jwtUtil.generateToken(tokenEntity.getUser().getEmail());
        return new AuthResponse(newAccessToken, refreshToken, tokenEntity.getUser().getEmail());
    }

    @Transactional  // Add to each method
    private AuthResponse generateTokens(User user) {
        String accessToken = jwtUtil.generateToken(user.getEmail());

        // create refresh token
        RefreshToken refreshToken = new RefreshToken();
        refreshToken.setUser(user);
        refreshToken.setToken(UUID.randomUUID().toString());
        refreshToken.setExpiryDate(Instant.now().plusMillis(REFRESH_TOKEN_DURATION_MS));

        refreshTokenRepository.deleteByUser(user); // remove old token
        refreshTokenRepository.save(refreshToken);

        return new AuthResponse(accessToken, refreshToken.getToken(), user.getEmail());
    }

    public String createPasswordResetToken(String email) {
        return userRepository.findByEmail(email)
                .map(user -> {
                    PasswordResetToken resetToken = new PasswordResetToken();
                    resetToken.setUser(user);
                    resetToken.setToken(UUID.randomUUID().toString());
                    resetToken.setExpiryDate(Instant.now().plusMillis(30 * 60 * 1000L)); // 30 minutes
                    passwordResetTokenRepository.save(resetToken);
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