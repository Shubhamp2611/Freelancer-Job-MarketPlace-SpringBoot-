import axiosInstance from './axiosConfig';

export const paymentAPI = {
  // Fund contract escrow (delegates to ContractController)
  createEscrowPayment: (contractId) =>
    axiosInstance.put(`/contracts/${contractId}/fund-escrow`),

  // Approve & release milestone payment (delegates to ContractController)
  releaseMilestone: (contractId, milestoneId, feedback) =>
    axiosInstance.put(`/contracts/milestones/${milestoneId}/approve`, null, {
      params: { feedback }
    }),
};