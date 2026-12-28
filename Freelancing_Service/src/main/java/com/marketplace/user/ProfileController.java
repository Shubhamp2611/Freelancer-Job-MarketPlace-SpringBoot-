package com.marketplace.user;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.marketplace.security.SecurityUtil;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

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
