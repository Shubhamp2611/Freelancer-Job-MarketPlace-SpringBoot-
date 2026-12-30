package com.marketplace.user;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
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

    private final SecurityUtil securityUtil;
    private final UserRepository userRepository;
    private final String uploadDirRoot;

    public ProfileController(SecurityUtil securityUtil,
                             UserRepository userRepository,
                             @Value("${app.file.upload-dir:uploads}") String uploadDirRoot) {
        this.securityUtil = securityUtil;
        this.userRepository = userRepository;
        this.uploadDirRoot = uploadDirRoot;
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
        byte[] bytes = file.getBytes();
        String ext = detectImageExtension(bytes);
        if (ext == null) {
            throw new RuntimeException("Only valid PNG, JPEG, or WebP images are allowed");
        }
        Path uploadDir = Paths.get(uploadDirRoot, "profiles").normalize();
        Files.createDirectories(uploadDir);
        String filename = UUID.randomUUID() + ext;
        Files.write(uploadDir.resolve(filename), bytes);

        User user = securityUtil.getCurrentUser();
        user.setProfilePictureUrl("/uploads/profiles/" + filename);
        return ResponseEntity.ok(UserProfileDTO.from(userRepository.save(user)));
    }

    // Validate actual file header bytes rather than trusting client-supplied Content-Type
    private static String detectImageExtension(byte[] bytes) {
        if (bytes.length >= 8
                && (bytes[0] & 0xFF) == 0x89 && bytes[1] == 0x50 && bytes[2] == 0x4E && bytes[3] == 0x47
                && bytes[4] == 0x0D && bytes[5] == 0x0A && bytes[6] == 0x1A && bytes[7] == 0x0A) {
            return ".png";
        }
        if (bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xFF) == 0xD8 && (bytes[2] & 0xFF) == 0xFF) {
            return ".jpg";
        }
        if (bytes.length >= 12
                && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P') {
            return ".webp";
        }
        return null;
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
