import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Check if user is authenticated
const checkAuth = async () => {
  try {
    const token = localStorage.getItem('token');
    if (!token) return null;

    const response = await axios.get(`${API_URL}/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (response.data.success) {
      return response.data.user;
    }
    return null;
  } catch (error) {
    console.error('Auth check error:', error);
    return null;
  }
};

// Login user
const login = async (email, password) => {
  try {
    const response = await axios.post(`${API_URL}/auth/login`, {
      email,
      password
    });

    if (response.data.success) {
      const { token, user } = response.data;
      localStorage.setItem('token', token);
      return { token, user };
    }
    
    throw new Error(response.data.message || 'Login failed');
  } catch (error) {
    console.error('Login error:', error);
    throw error;
  }
};

// Register user
const register = async (username, email, password, learningLanguage = 'es', nativeLanguage = 'en') => {
  try {
    const response = await axios.post(`${API_URL}/auth/register`, {
      username,
      email,
      password,
      learningLanguage,
      nativeLanguage
    });

    if (response.data.success) {
      const { token, user } = response.data;
      localStorage.setItem('token', token);
      return { token, user };
    }
    
    throw new Error(response.data.message || 'Registration failed');
  } catch (error) {
    console.error('Registration error:', error);
    throw error;
  }
};

// Logout user
const logout = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('auth-storage');
  window.location.href = '/login';
};

// Forgot password
const forgotPassword = async (email) => {
  try {
    const response = await axios.post(`${API_URL}/auth/forgot-password`, {
      email
    });

    if (response.data.success) {
      return response.data.message;
    }
    
    throw new Error(response.data.message || 'Failed to send reset link');
  } catch (error) {
    console.error('Forgot password error:', error);
    throw error;
  }
};

// Reset password
const resetPassword = async (token, newPassword) => {
  try {
    const response = await axios.post(`${API_URL}/auth/reset-password`, {
      token,
      newPassword
    });

    if (response.data.success) {
      return response.data.message;
    }
    
    throw new Error(response.data.message || 'Failed to reset password');
  } catch (error) {
    console.error('Reset password error:', error);
    throw error;
  }
};

// Get auth token
const getToken = () => {
  return localStorage.getItem('token');
};

// Set auth token
const setToken = (token) => {
  localStorage.setItem('token', token);
};

// Remove auth token
const removeToken = () => {
  localStorage.removeItem('token');
};

// Get auth header
const getAuthHeader = () => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Axios instance with auth interceptor
const authAxios = axios.create({
  baseURL: API_URL
});

authAxios.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

authAxios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      logout();
    }
    return Promise.reject(error);
  }
);

export {
  API_URL,
  checkAuth,
  login,
  register,
  logout,
  forgotPassword,
  resetPassword,
  getToken,
  setToken,
  removeToken,
  getAuthHeader,
  authAxios
};
