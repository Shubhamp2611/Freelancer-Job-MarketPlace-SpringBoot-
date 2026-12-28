package com.marketplace.config;

import java.security.Principal;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;

import com.marketplace.contract.Contract;
import com.marketplace.contract.ContractRepository;
import com.marketplace.security.CustomUserDetailsService;
import com.marketplace.security.JwtUtil;
import com.marketplace.user.User;
import com.marketplace.user.UserRepository;

@Component
public class WebSocketAuthChannelInterceptor implements ChannelInterceptor {

    private static final Pattern CONTRACT_DEST = Pattern.compile("^/(?:topic|app)/contracts/(\\d+)(?:/.*)?$");

    private final JwtUtil jwtUtil;
    private final CustomUserDetailsService userDetailsService;
    private final UserRepository userRepository;
    private final ContractRepository contractRepository;

    public WebSocketAuthChannelInterceptor(
            JwtUtil jwtUtil,
            CustomUserDetailsService userDetailsService,
            UserRepository userRepository,
            ContractRepository contractRepository) {
        this.jwtUtil = jwtUtil;
        this.userDetailsService = userDetailsService;
        this.userRepository = userRepository;
        this.contractRepository = contractRepository;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null || accessor.getCommand() == null) {
            return message;
        }

        StompCommand command = accessor.getCommand();
        if (StompCommand.CONNECT.equals(command)) {
            String authHeader = accessor.getFirstNativeHeader("Authorization");
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                throw new AccessDeniedException("Missing Bearer token on STOMP CONNECT");
            }
            String token = authHeader.substring(7);
            if (!jwtUtil.validateToken(token)) {
                throw new AccessDeniedException("Invalid JWT token on STOMP CONNECT");
            }
            String email = jwtUtil.extractEmail(token);
            UserDetails userDetails = userDetailsService.loadUserByUsername(email);
            UsernamePasswordAuthenticationToken auth =
                    new UsernamePasswordAuthenticationToken(userDetails, null, userDetails.getAuthorities());
            accessor.setUser(auth);
        } else if (StompCommand.SUBSCRIBE.equals(command) || StompCommand.SEND.equals(command)) {
            Principal principal = accessor.getUser();
            if (principal == null) {
                throw new AccessDeniedException("Unauthenticated STOMP " + command);
            }
            String destination = accessor.getDestination();
            if (destination == null) {
                throw new AccessDeniedException("Missing STOMP destination");
            }
            Matcher matcher = CONTRACT_DEST.matcher(destination);
            if (!matcher.matches()) {
                throw new AccessDeniedException("Unauthorized STOMP destination: " + destination);
            }
            Long contractId = Long.parseLong(matcher.group(1));
            User user = userRepository.findByEmail(principal.getName())
                    .orElseThrow(() -> new AccessDeniedException("User not found"));
            Contract contract = contractRepository.findById(contractId)
                    .orElseThrow(() -> new AccessDeniedException("Contract not found"));
            if (!contract.getClient().getId().equals(user.getId())
                    && !contract.getFreelancer().getId().equals(user.getId())) {
                throw new AccessDeniedException("Only contract participants can access this chat");
            }
        }
        return message;
    }
}
