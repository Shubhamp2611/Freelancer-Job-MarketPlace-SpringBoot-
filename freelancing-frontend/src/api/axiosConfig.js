import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://freelancer-job-marketplace-springboot.onrender.com/api';

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Request interceptor
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Log error for debugging
    console.error('API Error:', {
      url: error.config?.url,
      status: error.response?.status,
      data: error.response?.data,
      message: error.message
    });
    
    // Handle 429 Too Many Requests with retry
    if (error.response?.status === 429) {
      console.warn('Rate limited (429). Please wait before making more requests.');
      // Don't show alert, let the component handle it gracefully
    }
    
    // Handle 401 Unauthorized — attempt refresh token once before logging out
    const originalRequest = error.config;
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !originalRequest.url?.includes('/auth/')) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        try {
          const res = await axios.post(`${API_BASE_URL}/auth/refresh-token`, refreshToken, {
            headers: { 'Content-Type': 'text/plain' },
          });
          const newToken = res.data?.accessToken || res.data?.token;
          const newRefreshToken = res.data?.refreshToken;
          if (newToken) {
            localStorage.setItem('token', newToken);
            if (newRefreshToken) {
              localStorage.setItem('refreshToken', newRefreshToken);
            }
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            return axiosInstance(originalRequest);
          }
        } catch (refreshErr) {
          // Fall through to logout
        }
      }
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    
    // Handle network errors without blocking browser dialogs
    if (error.code === 'ECONNABORTED') {
      console.warn('Request timeout. Please check your connection.');
    }
    
    return Promise.reject(error);
  }
);

export default axiosInstance;