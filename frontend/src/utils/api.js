import axios from 'axios';
import { getToken, logout } from './authUtils';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor
api.interceptors.request.use(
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

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // Server responded with error
      const { status, data } = error.response;
      
      if (status === 401) {
        // Unauthorized - token might be expired
        logout();
      }
      
      // Add custom error message
      error.message = data.message || error.message;
    } else if (error.request) {
      // Request was made but no response received
      error.message = 'Network error - please check your connection';
    } else {
      // Something happened in setting up the request
      error.message = 'Request error';
    }
    
    return Promise.reject(error);
  }
);

// Course API
const courseApi = {
  getAll: (params = {}) => api.get('/courses', { params }),
  getById: (id) => api.get(`/courses/${id}`),
  getByLanguage: (languageCode) => api.get(`/courses/language/${languageCode}`),
  getPopular: (limit = 10) => api.get('/courses/popular', { params: { limit } }),
  getRecommended: () => api.get('/courses/recommended'),
  getMyCourses: () => api.get('/courses/my-courses'),
  enroll: (courseId) => api.post(`/courses/${courseId}/enroll`),
  create: (data) => api.post('/courses', data),
  update: (id, data) => api.put(`/courses/${id}`, data),
  delete: (id) => api.delete(`/courses/${id}`)
};

// Lesson API
const lessonApi = {
  getByCourse: (courseId) => api.get(`/courses/${courseId}/lessons`),
  getById: (id) => api.get(`/lessons/${id}`),
  getExercises: (id) => api.get(`/lessons/${id}/exercises`),
  complete: (id) => api.post(`/lessons/${id}/complete`),
  start: (id) => api.post(`/lessons/${id}/start`),
  create: (courseId, data) => api.post(`/courses/${courseId}/lessons`, data),
  update: (id, data) => api.put(`/lessons/${id}`, data),
  delete: (id) => api.delete(`/lessons/${id}`)
};

// Exercise API
const exerciseApi = {
  getById: (id) => api.get(`/exercises/${id}`),
  getTypes: () => api.get('/exercises/types'),
  submitAnswer: (id, data) => api.post(`/exercises/${id}/submit`, data),
  getPractice: (params = {}) => api.get('/exercises/practice', { params }),
  getReview: (params = {}) => api.get('/exercises/review', { params }),
  create: (lessonId, data) => api.post(`/lessons/${lessonId}/exercises`, data),
  update: (id, data) => api.put(`/exercises/${id}`, data),
  delete: (id) => api.delete(`/exercises/${id}`)
};

// Progress API
const progressApi = {
  getOverall: () => api.get('/progress'),
  getByCourse: (courseId) => api.get(`/progress/course/${courseId}`),
  getByLesson: (lessonId) => api.get(`/progress/lesson/${lessonId}`),
  getHistory: (params = {}) => api.get('/progress/history', { params }),
  getExerciseHistory: (params = {}) => api.get('/progress/exercises', { params }),
  resetLesson: (lessonId) => api.post(`/progress/lesson/${lessonId}/reset`)
};

// Gamification API
const gamificationApi = {
  getAchievements: () => api.get('/achievements'),
  getByCategory: (category) => api.get(`/achievements/category/${category}`),
  getMyAchievements: () => api.get('/achievements/my-achievements'),
  checkAchievements: () => api.post('/achievements/check'),
  getLeaderboard: (params = {}) => api.get('/leaderboard', { params }),
  getFriendsLeaderboard: () => api.get('/leaderboard/friends'),
  getStreak: () => api.get('/streak'),
  getDailyGoal: () => api.get('/daily-goal'),
  updateDailyGoal: (dailyGoal) => api.put('/daily-goal', { dailyGoal })
};

// User API
const userApi = {
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/me', data),
  changePassword: (data) => api.put('/auth/change-password', data)
};

// Vocabulary API
const vocabularyApi = {
  search: (query, languageCode = 'en') => api.get('/vocabulary/search', { 
    params: { query, languageCode } 
  }),
  getByCategory: (category, languageCode = 'en') => api.get('/vocabulary/category', { 
    params: { category, languageCode } 
  }),
  getRandom: (limit = 20) => api.get('/vocabulary/random', { 
    params: { limit } 
  })
};

export {
  api,
  courseApi,
  lessonApi,
  exerciseApi,
  progressApi,
  gamificationApi,
  userApi,
  vocabularyApi
};
