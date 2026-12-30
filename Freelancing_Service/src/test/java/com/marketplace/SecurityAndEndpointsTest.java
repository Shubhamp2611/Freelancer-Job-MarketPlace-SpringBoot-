package com.marketplace;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import com.marketplace.exception.GlobalExceptionHandler;
import com.marketplace.user.Role;
import com.marketplace.user.User;
import com.marketplace.user.UserRepository;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import org.springframework.mock.web.MockMultipartFile;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.marketplace.security.JwtUtil;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:testdb;DB_CLOSE_DELAY=-1;NON_KEYWORDS=USER",
        "spring.datasource.driverClassName=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "spring.flyway.enabled=false",
        "jwt.secret=test-secret-key-that-is-at-least-32-characters-long-123456"
})
@AutoConfigureMockMvc
class SecurityAndEndpointsTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Test
    void openJobsIsPublicAndMyJobsRequiresClientAuth() throws Exception {
        mockMvc.perform(get("/api/jobs/open"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/jobs/my-jobs"))
                .andExpect(status().isForbidden());
    }

    @Test
    void cannotSelfRegisterAsAdmin() throws Exception {
        String body = """
                {"name":"Hacker","email":"admin-attempt@test.com","password":"password123","role":"ADMIN"}
                """;
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Cannot self-register as ADMIN"));
    }

    @Test
    void registerClientAndFetchProfileMe() throws Exception {
        String body = """
                {"name":"Test Client","email":"client1@test.com","password":"password123","role":"CLIENT"}
                """;
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        String token = json.has("accessToken") ? json.get("accessToken").asText() : json.get("token").asText();

        mockMvc.perform(get("/api/profile/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("client1@test.com"))
                .andExpect(jsonPath("$.role").value("CLIENT"))
                .andExpect(jsonPath("$.password").doesNotExist());
    }

    @Test
    void jwtSecretRequiredOutsideDevProfile() {
        MockEnvironment nonDev = new MockEnvironment();
        assertThrows(IllegalStateException.class, () -> new JwtUtil("", 86400000L, nonDev));

        MockEnvironment dev = new MockEnvironment();
        dev.setActiveProfiles("dev");
        new JwtUtil("", 86400000L, dev).generateToken("dev@test.com");
    }

    @Test
    void actuatorHealthAndOpenApiDocsAreAccessible() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));

        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.openapi").exists());
    }

    @Test
    void unhandledExceptionReturns500WithoutLeakingInternalMessage() {
        ResponseEntity<Map<String, Object>> response = new GlobalExceptionHandler()
                .handleException(new Exception("internal-sql-secret-detail"));
        assertEquals(500, response.getStatusCode().value());
        assertEquals("Internal Server Error", response.getBody().get("error"));
        assertEquals("An unexpected error occurred", response.getBody().get("message"));
        assertFalse(response.getBody().toString().contains("internal-sql-secret-detail"));
    }

    @Test
    void proposalListingRequiresAdminAndJobsByStatusIsPublic() throws Exception {
        mockMvc.perform(get("/api/jobs/status/OPEN"))
                .andExpect(status().isOk());

        // Register a client and freelancer
        String clientBody = "{\"name\":\"P Client\",\"email\":\"pclient@test.com\",\"password\":\"password123\",\"role\":\"CLIENT\"}";
        JsonNode clientJson = objectMapper.readTree(mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON).content(clientBody))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        String clientToken = clientJson.has("accessToken") ? clientJson.get("accessToken").asText() : clientJson.get("token").asText();

        String flBody = "{\"name\":\"P FL\",\"email\":\"pfl@test.com\",\"password\":\"password123\",\"role\":\"FREELANCER\"}";
        JsonNode flJson = objectMapper.readTree(mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON).content(flBody))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        String flToken = flJson.has("accessToken") ? flJson.get("accessToken").asText() : flJson.get("token").asText();

        // Non-admins blocked (403)
        mockMvc.perform(get("/api/proposals").header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/proposals/status/PENDING").header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/proposals").header("Authorization", "Bearer " + flToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/proposals/status/PENDING").header("Authorization", "Bearer " + flToken))
                .andExpect(status().isForbidden());

        // Admin allowed (200)
        User admin = new User();
        admin.setName("Admin");
        admin.setEmail("admin-prop@test.com");
        admin.setPassword(passwordEncoder.encode("password123"));
        admin.setRole(Role.ADMIN);
        userRepository.save(admin);

        JsonNode adminJson = objectMapper.readTree(mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin-prop@test.com\",\"password\":\"password123\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        String adminToken = adminJson.has("accessToken") ? adminJson.get("accessToken").asText() : adminJson.get("token").asText();

        mockMvc.perform(get("/api/proposals").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/proposals/status/PENDING").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
    }

    @Test
    void phase1HardeningRejectsSpoofedImageShortPasswordAndDoesNotEnumerateForgotPassword() throws Exception {
        // Short password rejected by @Size(min = 8)
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Short\",\"email\":\"shortpw@test.com\",\"password\":\"12345\",\"role\":\"CLIENT\"}"))
                .andExpect(status().isBadRequest());

        // Role USER / missing role rejected on registration
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"NoRole\",\"email\":\"norole@test.com\",\"password\":\"password123\"}"))
                .andExpect(status().isBadRequest());

        // Forgot password does not reveal whether an email exists
        mockMvc.perform(post("/api/auth/forgot-password")
                        .param("email", "does-not-exist@test.com"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Password reset instructions sent if account exists"));

        // Spoofed PNG upload (HTML bytes labeled image/png) rejected
        String body = "{\"name\":\"Upload Client\",\"email\":\"uploadc@test.com\",\"password\":\"password123\",\"role\":\"CLIENT\"}";
        JsonNode json = objectMapper.readTree(mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        String token = json.has("accessToken") ? json.get("accessToken").asText() : json.get("token").asText();

        MockMultipartFile spoofed = new MockMultipartFile(
                "file", "evil.png", "image/png", "<script>alert(1)</script>".getBytes());
        mockMvc.perform(multipart("/api/profile/picture")
                        .file(spoofed)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest());
    }
}
