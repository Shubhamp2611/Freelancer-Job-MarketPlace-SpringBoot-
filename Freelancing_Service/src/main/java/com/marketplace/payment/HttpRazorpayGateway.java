package com.marketplace.payment;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import com.fasterxml.jackson.databind.JsonNode;

@Component
public class HttpRazorpayGateway implements RazorpayGateway {

    private final RestClient restClient;
    private final String keyId;
    private final String keySecret;

    public HttpRazorpayGateway(
            @Value("${razorpay.key-id:}") String keyId,
            @Value("${razorpay.key-secret:}") String keySecret) {
        this.keyId = keyId;
        this.keySecret = keySecret;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(10));
        this.restClient = RestClient.builder()
                .baseUrl("https://api.razorpay.com/v1")
                .requestFactory(factory)
                .build();
    }

    @Override
    public String createOrder(long amountPaise, String currency, String receipt) {
        JsonNode res = restClient.post()
                .uri("/orders")
                .header("Authorization", basicAuth())
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of(
                        "amount", amountPaise,
                        "currency", currency,
                        "receipt", receipt
                ))
                .retrieve()
                .body(JsonNode.class);
        if (res == null || res.path("id").asText("").isBlank()) {
            throw new IllegalStateException("Failed to create Razorpay order");
        }
        return res.get("id").asText();
    }

    @Override
    public RazorpayPayment fetchPayment(String paymentId) {
        JsonNode res = restClient.get()
                .uri("/payments/{id}", paymentId)
                .header("Authorization", basicAuth())
                .retrieve()
                .body(JsonNode.class);
        if (res == null || res.path("id").asText("").isBlank()) {
            throw new IllegalStateException("Failed to fetch Razorpay payment");
        }
        return new RazorpayPayment(
                res.get("id").asText(),
                res.path("order_id").asText(""),
                res.path("amount").asLong(-1),
                res.path("currency").asText(""),
                res.path("status").asText("")
        );
    }

    private String basicAuth() {
        String raw = keyId + ":" + keySecret;
        return "Basic " + Base64.getEncoder().encodeToString(raw.getBytes(StandardCharsets.UTF_8));
    }
}
