package com.marketplace.payment;

public interface RazorpayGateway {

    record RazorpayPayment(String id, String orderId, long amountPaise, String currency, String status) {}

    String createOrder(long amountPaise, String currency, String receipt);

    RazorpayPayment fetchPayment(String paymentId);
}
