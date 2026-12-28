package com.marketplace;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.MessageBuilder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:wssec;DB_CLOSE_DELAY=-1",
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
class WebSocketSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    @Qualifier("clientInboundChannel")
    private MessageChannel clientInboundChannel;

    private String registerAndGetToken(String name, String email, String role) throws Exception {
        String body = String.format(
                "{\"name\":\"%s\",\"email\":\"%s\",\"password\":\"password123\",\"role\":\"%s\"}",
                name, email, role);
        MvcResult res = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
        return json.has("accessToken") ? json.get("accessToken").asText() : json.get("token").asText();
    }

    private StompHeaderAccessor connectAndGetSessionUser(String token) {
        StompHeaderAccessor connectAccessor = StompHeaderAccessor.create(StompCommand.CONNECT);
        connectAccessor.setLeaveMutable(true);
        if (token != null) {
            connectAccessor.addNativeHeader("Authorization", "Bearer " + token);
        }
        Message<byte[]> connectMsg = MessageBuilder.createMessage(new byte[0], connectAccessor.getMessageHeaders());
        clientInboundChannel.send(connectMsg);
        return connectAccessor;
    }

    @Test
    void stompRejectsUnauthenticatedConnectAndOutsideUserSubscribeOrSend() throws Exception {
        // 1. Unauthenticated CONNECT is rejected
        assertThrows(MessagingException.class, () -> connectAndGetSessionUser(null));

        String clientToken = registerAndGetToken("WS Client", "ws-client@test.com", "CLIENT");
        String freelancerToken = registerAndGetToken("WS Freelancer", "ws-fl@test.com", "FREELANCER");
        String outsiderToken = registerAndGetToken("WS Outsider", "ws-outsider@test.com", "CLIENT");

        // Create job -> proposal -> accept -> contract
        MvcResult jobRes = mockMvc.perform(post("/api/jobs")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"WS Job","description":"Chat security test with sufficient length","type":"FIXED_PRICE","budget":200.00,"estimatedDuration":5}
                                """))
                .andExpect(status().isOk())
                .andReturn();
        long jobId = objectMapper.readTree(jobRes.getResponse().getContentAsString()).get("id").asLong();

        MvcResult propRes = mockMvc.perform(post("/api/proposals")
                        .header("Authorization", "Bearer " + freelancerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format(
                                "{\"jobId\":%d,\"coverLetter\":\"Experienced developer ready to implement real-time STOMP chat securely.\",\"proposedPrice\":200.00,\"estimatedDays\":3}",
                                jobId)))
                .andExpect(status().isOk())
                .andReturn();
        long proposalId = objectMapper.readTree(propRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(put("/api/proposals/" + proposalId + "/accept")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk());

        MvcResult contractRes = mockMvc.perform(post("/api/contracts")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format(
                                "{\"proposalId\":%d,\"title\":\"WS Contract\",\"description\":\"Chat test\",\"startDate\":\"2026-12-29T10:00:00\",\"dueDate\":\"2027-01-10T10:00:00\",\"deadline\":\"2027-01-10T10:00:00\"}",
                                proposalId)))
                .andExpect(status().isOk())
                .andReturn();
        long contractId = objectMapper.readTree(contractRes.getResponse().getContentAsString()).get("id").asLong();

        // 2. Contract client can SUBSCRIBE
        StompHeaderAccessor clientConnect = connectAndGetSessionUser(clientToken);
        StompHeaderAccessor subClient = StompHeaderAccessor.create(StompCommand.SUBSCRIBE);
        subClient.setUser(clientConnect.getUser());
        subClient.setDestination("/topic/contracts/" + contractId + "/messages");
        clientInboundChannel.send(MessageBuilder.createMessage(new byte[0], subClient.getMessageHeaders()));

        // 3. Outside user is REJECTED on SUBSCRIBE and SEND
        StompHeaderAccessor outsiderConnect = connectAndGetSessionUser(outsiderToken);
        StompHeaderAccessor subOutsider = StompHeaderAccessor.create(StompCommand.SUBSCRIBE);
        subOutsider.setUser(outsiderConnect.getUser());
        subOutsider.setDestination("/topic/contracts/" + contractId + "/messages");
        assertThrows(MessagingException.class, () ->
                clientInboundChannel.send(MessageBuilder.createMessage(new byte[0], subOutsider.getMessageHeaders())));

        StompHeaderAccessor sendOutsider = StompHeaderAccessor.create(StompCommand.SEND);
        sendOutsider.setUser(outsiderConnect.getUser());
        sendOutsider.setDestination("/app/contracts/" + contractId + "/messages");
        assertThrows(MessagingException.class, () ->
                clientInboundChannel.send(MessageBuilder.createMessage("hi".getBytes(), sendOutsider.getMessageHeaders())));
    }
}
