import axiosInstance from './axiosConfig';

export const jobAPI = {
  getJobs: (filter = 'open') => 
    axiosInstance.get(`/jobs/${filter}`),
  
  getJobById: (id) => 
    axiosInstance.get(`/jobs/${id}`),
  
  createJob: (data) => 
    axiosInstance.post('/jobs', data),
  
  updateJob: (id, data) => 
    axiosInstance.put(`/jobs/${id}`, data),
  
  deleteJob: (id) => 
    axiosInstance.delete(`/jobs/${id}`),
  
  searchJobs: (keyword, page = 0, size = 10) => 
    axiosInstance.get(`/jobs/search`, {
      params: { keyword, page, size }
    }),
};