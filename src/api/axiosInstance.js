import axios from 'axios';
import { API_BASE_URL } from './apiConfig';

const getFriendlyErrorMessage = (error) => {
  const status = error.response?.status;
  const backendMessage = error.response?.data?.message;

  if (!error.response) {
    return error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT'
      ? 'The server took too long to respond. Please try again.'
      : 'Unable to reach Quick-Fix. Check your connection and try again.';
  }

  if (status === 401) {
    return error.config?._quickfixHadAuthToken
      ? 'Your session has expired. Please sign in again.'
      : backendMessage || 'Email or password is incorrect.';
  }
  if (status === 403) return 'You do not have permission to do that.';
  if (status === 404) return 'The requested item could not be found.';
  if (status >= 500) return 'Quick-Fix is temporarily unavailable. Please try again later.';
  if (status === 400 || status === 409 || status === 422) {
    return backendMessage || 'Please check your information and try again.';
  }
  return 'The request could not be completed. Please try again.';
};

const applySafeErrorMessage = (error, message) => {
  error.userMessage = message;
  error.message = message;

  // Existing screens sometimes display response.data.message directly.
  if ([401, 403, 404].includes(error.response?.status) || error.response?.status >= 500) {
    if (error.response?.data && typeof error.response.data === 'object') {
      error.response.data.message = message;
    }
  }
};

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 25000,
});

// Request Interceptor
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('quickfix_token');
    config._quickfixHadAuthToken = Boolean(token);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const hadAuthToken = Boolean(error.config?._quickfixHadAuthToken);

    if (status === 401 && hadAuthToken) {
      localStorage.removeItem('quickfix_role');
      localStorage.removeItem('quickfix_user');
      localStorage.removeItem('quickfix_token');
      window.dispatchEvent(new Event('quickfix:session-expired'));
    }

    applySafeErrorMessage(error, getFriendlyErrorMessage(error));
    return Promise.reject(error);
  }
);

export default axiosInstance;
