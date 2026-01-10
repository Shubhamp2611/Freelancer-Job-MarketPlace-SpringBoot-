import axiosInstance from './axiosConfig';

export const paymentAPI = {
  // Create escrow payment
  createEscrowPayment: (contractId, clientId) => 
    axiosInstance.post(`/payments/escrow/${contractId}`, null, {
      params: { clientId }
    }),
  
  // Get payment history
  getPaymentHistory: (userId) => 
    axiosInstance.get(`/payments/history/${userId}`),
  
  // Withdraw earnings
  withdrawEarnings: (freelancerId, amount) => 
    axiosInstance.post(`/payments/withdraw/${freelancerId}`, null, {
      params: { amount }
    }),
};