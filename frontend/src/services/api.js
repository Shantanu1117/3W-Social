import axios from 'axios';

export const TOKEN_STORAGE_KEY = '3w_social_token';

const normalizeBaseUrl = (value) => (value ? value.trim().replace(/\/+$/, '') : '');

const configuredApiUrl = normalizeBaseUrl(import.meta.env.VITE_API_URL);
export const apiBaseUrl =
  configuredApiUrl || (import.meta.env.DEV ? 'http://localhost:5001/api' : '');

export const isApiConfigured = Boolean(apiBaseUrl);

let unauthorizedHandler = null;

export const registerUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

export const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 45000
});

api.interceptors.request.use((config) => {
  if (!isApiConfigured) {
    const configError = new Error(
      'API URL is not configured. Set VITE_API_URL in your deployment environment variables.'
    );
    configError.code = 'ERR_API_NOT_CONFIGURED';
    return Promise.reject(configError);
  }
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthAttempt = url.includes('/auth/login') || url.includes('/auth/signup');

    if (status === 401 && !isAuthAttempt && typeof unauthorizedHandler === 'function') {
      unauthorizedHandler();
    }

    return Promise.reject(error);
  }
);

export const extractApiError = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.code === 'ERR_API_NOT_CONFIGURED') {
    return error.message;
  }
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.code === 'ECONNABORTED') {
    return 'Request timed out. Please check your connection and try again.';
  }
  if (!error?.response) {
    return 'Unable to reach the server. Please make sure the API is running.';
  }
  return fallback;
};
