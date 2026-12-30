import { paymentAPI } from '../api/paymentAPI';

/**
 * Initiates a server-side Razorpay order, opens test/live Checkout, and
 * resolves ONLY after POST /api/payments/escrow/{id}/verify confirms funding.
 */
export async function payEscrowWithRazorpay(contractId, description) {
  const { data: order } = await paymentAPI.createEscrowPayment(contractId);
  const key = order?.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID;

  if (!key) {
    throw new Error('Razorpay key is not configured on the server. Set RAZORPAY_KEY_ID and retry.');
  }
  if (!order?.orderId) {
    throw new Error('Server did not return a Razorpay order ID.');
  }
  if (!window.Razorpay) {
    throw new Error('Razorpay Checkout script failed to load. Check your connection and refresh.');
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      fn(value);
    };

    const rzp = new window.Razorpay({
      key,
      amount: Math.round(Number(order.amount) * 100),
      currency: order.currency || 'INR',
      order_id: order.orderId,
      name: 'Freelancer Marketplace',
      description: description || `Escrow for Contract #${contractId}`,
      handler: async (response) => {
        try {
          const { data: verification } = await paymentAPI.verifyEscrowPayment(contractId, {
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
          if (!verification?.escrowFunded) {
            finish(reject, new Error('Server did not confirm escrow funding.'));
            return;
          }
          finish(resolve, verification);
        } catch (err) {
          finish(reject, new Error(err.response?.data?.message || 'Payment verification failed on server.'));
        }
      },
      modal: {
        ondismiss: () => finish(reject, new Error('Payment cancelled before completion.')),
      },
    });

    rzp.on('payment.failed', (resp) => {
      finish(reject, new Error(resp?.error?.description || 'Razorpay payment failed.'));
    });

    rzp.open();
  });
}
