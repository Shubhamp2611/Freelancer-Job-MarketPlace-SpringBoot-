import axiosInstance from './axiosConfig';

// Check if we have mock contract in localStorage
const getMockContract = () => {
  try {
    const mockContract = localStorage.getItem('mock_contract');
    return mockContract ? JSON.parse(mockContract) : null;
  } catch (e) {
    return null;
  }
};

export const contractAPI = {
  // Create contract
  createContract: (data) => 
    axiosInstance.post('/contracts', data),
  
  // Get contract by ID
  getContractById: async (contractId) => {
    try {
      const response = await axiosInstance.get(`/contracts/${contractId}`);
      return response;
    } catch (error) {
      // If endpoint fails, check mock data
      const mockContract = getMockContract();
      if (mockContract && mockContract.id === parseInt(contractId)) {
        console.log('Using mock contract data');
        return { data: mockContract };
      }
      throw error;
    }
  },
  
  // Get my contracts
  getMyContracts: async () => {
    try {
      const response = await axiosInstance.get('/contracts/my-contracts');
      // If response is empty array but we have mock data, add it
      if (response.data && response.data.length === 0) {
        const mockContract = getMockContract();
        if (mockContract) {
          console.log('Adding mock contract to empty response');
          return { data: [mockContract] };
        }
      }
      return response;
    } catch (error) {
      // If endpoint fails, return mock data
      const mockContract = getMockContract();
      if (mockContract) {
        console.log('Using mock contract data due to API error');
        return { data: [mockContract] };
      }
      throw error;
    }
  },
  
  // Fund escrow
  fundEscrow: (contractId) => 
    axiosInstance.put(`/contracts/${contractId}/fund-escrow`),
  
  // Complete contract
  completeContract: (contractId, rating, review) => 
    axiosInstance.put(`/contracts/${contractId}/complete`, null, {
      params: { rating, review }
    }),
  
  // Get milestones
  getMilestones: (contractId) => 
    axiosInstance.get(`/contracts/${contractId}/milestones`),
};