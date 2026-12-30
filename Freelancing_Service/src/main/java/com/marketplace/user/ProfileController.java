package com.marketplace.user;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.marketplace.security.SecurityUtil;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private static final long MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
    private static final Set<String> ALLOWED_TYPES = Set.of("image/png", "image/jpeg", "image/webp");

    private final SecurityUtil securityUtil;
    private final UserRepository userRepository;

    public ProfileController(SecurityUtil securityUtil, UserRepository userRepository) {
        this.securityUtil = securityUtil;
        this.userRepository = userRepository;
    }

    @GetMapping("/me")
    public ResponseEntity<UserProfileDTO> getMe() {
        return ResponseEntity.ok(UserProfileDTO.from(securityUtil.getCurrentUser()));
    }

    @PutMapping
    public ResponseEntity<UserProfileDTO> updateProfile(@RequestBody Map<String, String> updates) {
        User user = securityUtil.getCurrentUser();
        String name = updates.get("name");
        if (name != null && !name.isBlank()) {
            user.setName(name.trim());
        }
        return ResponseEntity.ok(UserProfileDTO.from(userRepository.save(user)));
    }

    @PostMapping("/picture")
    public ResponseEntity<UserProfileDTO> uploadProfilePicture(@RequestParam("file") MultipartFile file) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new RuntimeException("File is required");
        }
        if (file.getSize() > MAX_IMAGE_BYTES) {
            throw new RuntimeException("Profile picture must be 2 MB or smaller");
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_TYPES.contains(contentType)) {
            throw new RuntimeException("Only PNG, JPEG, or WebP images are allowed");
        }
        String ext = contentType.equals("image/png") ? ".png" : contentType.equals("image/webp") ? ".webp" : ".jpg";
        Path uploadDir = Paths.get("uploads", "profiles");
        Files.createDirectories(uploadDir);
        String filename = UUID.randomUUID() + ext;
        Files.write(uploadDir.resolve(filename), file.getBytes());

        User user = securityUtil.getCurrentUser();
        user.setProfilePictureUrl("/uploads/profiles/" + filename);
        return ResponseEntity.ok(UserProfileDTO.from(userRepository.save(user)));
    }

    @GetMapping("/freelancers")
    public ResponseEntity<List<UserProfileDTO>> getFreelancers() {
        return ResponseEntity.ok(
                userRepository.findByRole(Role.FREELANCER).stream()
                        .map(UserProfileDTO::from)
                        .toList()
        );
    }

    @GetMapping("/clients")
    public ResponseEntity<List<UserProfileDTO>> getClients() {
        return ResponseEntity.ok(
                userRepository.findByRole(Role.CLIENT).stream()
                        .map(UserProfileDTO::from)
                        .toList()
        );
    }
}
