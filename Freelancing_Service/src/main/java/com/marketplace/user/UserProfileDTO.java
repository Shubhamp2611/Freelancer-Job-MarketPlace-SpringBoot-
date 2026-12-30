package com.marketplace.user;

import java.time.LocalDateTime;

public record UserProfileDTO(
        Long id,
        String name,
        String email,
        Role role,
        LocalDateTime createdAt,
        String profilePictureUrl,
        boolean emailVerified
) {
    public static UserProfileDTO from(User user) {
        return new UserProfileDTO(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.getCreatedAt(),
                user.getProfilePictureUrl(),
                user.isEmailVerified()
        );
    }
}
