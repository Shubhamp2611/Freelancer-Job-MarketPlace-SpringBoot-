package com.marketplace;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import com.marketplace.exception.GlobalExceptionHandler;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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
}
