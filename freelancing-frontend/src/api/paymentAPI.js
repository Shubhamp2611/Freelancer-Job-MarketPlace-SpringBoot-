import axiosInstance from './axiosConfig';

export const paymentAPI = {
  // Initiate Razorpay escrow order
  createEscrowPayment: (contractId) =>
    axiosInstance.post(`/payments/escrow/${contractId}`),

  // Verify Razorpay checkout payment
  verifyEscrowPayment: (contractId, payload) =>
    axiosInstance.post(`/payments/escrow/${contractId}/verify`, payload),

  // Approve & release milestone payment (delegates to ContractController)
  releaseMilestone: (contractId, milestoneId, feedback) =>
    axiosInstance.put(`/contracts/milestones/${milestoneId}/approve`, null, {
      params: { feedback }
    }),
};