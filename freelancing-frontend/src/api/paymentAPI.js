import axiosInstance from './axiosConfig';

export const paymentAPI = {
  // Initiate Razorpay escrow order
  createEscrowPayment: (contractId) =>
    axiosInstance.post(`/payments/escrow/${contractId}`),

  // Verify Razorpay checkout payment
  verifyEscrowPayment: (contractId, payload) =>
    axiosInstance.post(`/payments/escrow/${contractId}/verify`, payload),

  createMilestoneEscrowPayment: (milestoneId) =>
    axiosInstance.post(`/payments/escrow/milestones/${milestoneId}`),

  verifyMilestoneEscrowPayment: (milestoneId, payload) =>
    axiosInstance.post(`/payments/escrow/milestones/${milestoneId}/verify`, payload),

  // Approve & release milestone payment (delegates to ContractController)
  releaseMilestone: (contractId, milestoneId, feedback) =>
    axiosInstance.put(`/contracts/milestones/${milestoneId}/approve`, null, {
      params: { feedback }
    }),

  // Fetch user's append-only ledger history
  getHistory: () =>
    axiosInstance.get('/payments/history'),

  // Withdraw released freelancer earnings (supports Idempotency-Key)
  withdraw: (amount, idempotencyKey) =>
    axiosInstance.post('/payments/withdraw', null, {
      params: { amount },
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {},
    }),
};