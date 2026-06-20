/**
 * API Service
 * Axios instance with base configuration for Farm2Home Backend
 */

import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

// API Base URL - change this based on environment
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Token storage key
const TOKEN_KEY = 'farm2home_token';
const USER_KEY = 'farm2home_user';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Only clear auth and redirect if NOT on auth-related endpoints
      const isAuthEndpoint = error.config?.url?.includes('/api/auth/') || 
                            error.config?.url?.includes('/api/otp/');
      
      if (!isAuthEndpoint) {
        // Token expired or invalid - clear auth data
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        // Redirect to login only if not already there
        if (!window.location.pathname.includes('/auth')) {
          window.location.href = '/auth';
        }
      }
    }
    return Promise.reject(error);
  }
);

// ============================================
// TOKEN MANAGEMENT
// ============================================

export const setAuthToken = (token: string): void => {
  localStorage.setItem(TOKEN_KEY, token);
};

export const getAuthToken = (): string | null => {
  return localStorage.getItem(TOKEN_KEY);
};

export const removeAuthToken = (): void => {
  localStorage.removeItem(TOKEN_KEY);
};

// ============================================
// USER STORAGE
// ============================================

export interface User {
  id: string;
  email: string;
  phone?: string | null;
  username?: string | null;
  avatar_url?: string | null;
  date_of_birth?: string | null;
  gender?: 'male' | 'female' | 'other' | null;
  preferred_language?: string | null;
  role: 'customer' | 'farmer' | 'admin';
  is_verified: boolean;
  created_at?: string;
}

export const setStoredUser = (user: User): void => {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const getStoredUser = (): User | null => {
  const userStr = localStorage.getItem(USER_KEY);
  if (!userStr) return null;
  try {
    return JSON.parse(userStr);
  } catch {
    return null;
  }
};

export const removeStoredUser = (): void => {
  localStorage.removeItem(USER_KEY);
};

export const clearAuthData = (): void => {
  removeAuthToken();
  removeStoredUser();
};

// ============================================
// API RESPONSE TYPES
// ============================================

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  field?: string;
  expiresIn?: number;
  // Direct response fields (for auth endpoints)
  token?: string;
  user?: User;
}

export interface AuthResponse {
  user: User;
  token: string;
}

// ============================================
// ERROR HANDLING
// ============================================

export const getErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ApiResponse>;
    return axiosError.response?.data?.message || axiosError.message || 'An error occurred';
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unexpected error occurred';
};

export default api;
