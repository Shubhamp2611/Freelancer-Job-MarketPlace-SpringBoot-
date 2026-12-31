package com.marketplace.security;

import java.io.IOException;
import java.time.Instant;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 1)
public class RateLimitFilter extends OncePerRequestFilter {

    private static final Set<String> AUTH_PATHS = Set.of(
            "/api/auth/login",
            "/api/auth/register",
            "/api/auth/forgot-password"
    );

    private static final int MAX_COUNTERS = 10_000;

    // shortcut: single-JVM in-memory window; move to Redis/Bucket4j when scaling past 1 backend instance
    private final ConcurrentHashMap<String, WindowCounter> counters = new ConcurrentHashMap<>();

    private final boolean enabled;
    private final int authLimit;
    private final long windowMs;
    private final boolean trustProxy;

    @Autowired
    public RateLimitFilter(
            @Value("${rate-limiting.enabled:false}") boolean enabled,
            @Value("${rate-limiting.auth-limit:5}") int authLimit,
            @Value("${rate-limiting.time-duration-minutes:1}") long windowMinutes,
            @Value("${rate-limiting.trust-proxy:false}") boolean trustProxy) {
        this.enabled = enabled;
        this.authLimit = authLimit;
        this.windowMs = Math.max(1, windowMinutes) * 60_000L;
        this.trustProxy = trustProxy;
    }

    public RateLimitFilter(boolean enabled, int authLimit, long windowMinutes) {
        this(enabled, authLimit, windowMinutes, false);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        if (!enabled || !"POST".equalsIgnoreCase(request.getMethod())
                || !AUTH_PATHS.contains(request.getRequestURI())) {
            filterChain.doFilter(request, response);
            return;
        }

        String clientKey = resolveClientIp(request) + ":" + request.getRequestURI();
        long now = System.currentTimeMillis();
        // Evict expired windows before accepting new keys so spoofed IPs cannot exhaust JVM heap
        if (counters.size() >= MAX_COUNTERS) {
            counters.entrySet().removeIf(e -> now - e.getValue().windowStart >= windowMs);
        }
        WindowCounter counter = counters.compute(clientKey, (k, existing) -> {
            if (existing == null || now - existing.windowStart >= windowMs) {
                return new WindowCounter(now);
            }
            existing.count.incrementAndGet();
            return existing;
        });

        if (counter.count.get() > authLimit) {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write(String.format(
                    "{\"timestamp\":\"%s\",\"status\":429,\"error\":\"Too Many Requests\",\"message\":\"Rate limit exceeded. Please try again later.\"}",
                    Instant.now()));
            return;
        }

        filterChain.doFilter(request, response);
    }

    private String resolveClientIp(HttpServletRequest request) {
        if (trustProxy) {
            String forwarded = request.getHeader("X-Forwarded-For");
            if (forwarded != null && !forwarded.isBlank()) {
                return forwarded.split(",")[0].trim();
            }
        }
        return request.getRemoteAddr();
    }

    private static final class WindowCounter {
        final long windowStart;
        final AtomicInteger count = new AtomicInteger(1);

        WindowCounter(long windowStart) {
            this.windowStart = windowStart;
        }
    }
}
