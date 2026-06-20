/**
 * Authentication Types
 * TypeScript interfaces for authentication-related data
 */

import { Request } from 'express';

// User interface matching profiles table
export interface User {
  id: string;
  email: string;
  username?: string;
  phone?: string;
  avatar_url?: string;
  date_of_birth?: string;
  gender?: 'male' | 'female' | 'other';
  preferred_language?: string;
  role: 'customer' | 'farmer' | 'admin';
  is_verified: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// JWT Payload
export interface JWTPayload {
  id: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

// Extended Request with user
export interface AuthRequest extends Request {
  user?: User;
  file?: Express.Multer.File;
}

// Signup request body
export interface SignupRequest {
  email: string;
  password: string;
  username: string;
  phone?: string;
}

// Login request body
export interface LoginRequest {
  email: string;
  password: string;
}

// Auth response
export interface AuthResponse {
  success: boolean;
  message: string;
  token?: string;
  user?: Omit<User, 'password'>;
}

// Profile update request
export interface UpdateProfileRequest {
  username?: string;
  phone?: string;
  avatar_url?: string;
  date_of_birth?: string;
  gender?: 'male' | 'female' | 'other';
  preferred_language?: string;
  notification_preferences?: {
    email?: boolean;
    sms?: boolean;
    push?: boolean;
  };
}
