import axiosInstance from './axiosConfig';

export const adminAPI = {
  getDashboardStats: () => 
    axiosInstance.get('/admin/dashboard'),
  
  getFinancialReport: () => 
    axiosInstance.get('/admin/financials'),
  
  getUsers: () => 
    axiosInstance.get('/admin/users'),

  resolveDispute: (contractId, resolution, notes) =>
    axiosInstance.put(`/admin/contracts/${contractId}/resolve-dispute`, null, {
      params: { resolution, notes }
    }),
};