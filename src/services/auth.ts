/**
 * Authentication Service
 * API calls for authentication and OTP verification
 */

import api, { 
  ApiResponse, 
  AuthResponse, 
  User,
  setAuthToken, 
  setStoredUser, 
  clearAuthData,
  getErrorMessage 
} from '@/lib/api';

// ============================================
// REQUEST TYPES
// ============================================

export interface SignupRequest {
  email: string;
  password: string;
  username: string;
  phone?: string;
  role?: 'customer' | 'farmer';
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface OTPVerifyRequest {
  email: string;
  otpCode: string;
}

export interface ResetPasswordRequest {
  email: string;
  otpCode: string;
  newPassword: string;
}

export interface UpdateProfileRequest {
  phone?: string;
  username?: string;
  dateOfBirth?: string;
  gender?: 'male' | 'female' | 'other';
  preferredLanguage?: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

// ============================================
// PASSWORD-BASED AUTH
// ============================================

/**
 * Traditional signup with password (no OTP)
 */
export const signup = async (data: SignupRequest): Promise<ApiResponse<AuthResponse>> => {
  try {
    const response = await api.post<ApiResponse>('/api/auth/signup', {
      email: data.email,
      password: data.password,
      phone: data.phone,
      username: data.username,
    });
    
    // Backend returns token and user at root level
    if (response.data.success && response.data.token && response.data.user) {
      setAuthToken(response.data.token);
      setStoredUser(response.data.user);
    }
    
    return {
      ...response.data,
      data: response.data.token && response.data.user ? {
        token: response.data.token,
        user: response.data.user,
      } : undefined,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Login with password
 */
export const login = async (data: LoginRequest): Promise<ApiResponse<AuthResponse>> => {
  try {
    const response = await api.post<ApiResponse>('/api/auth/login', data);
    
    // Backend returns token and user at root level
    if (response.data.success && response.data.token && response.data.user) {
      setAuthToken(response.data.token);
      setStoredUser(response.data.user);
    }
    
    return {
      ...response.data,
      data: response.data.token && response.data.user ? {
        token: response.data.token,
        user: response.data.user,
      } : undefined,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Logout user
 */
export const logout = async (): Promise<void> => {
  try {
    await api.post('/api/auth/logout');
  } catch {
    // Ignore errors, clear local data anyway
  } finally {
    clearAuthData();
  }
};

// ============================================
// OTP-BASED SIGNUP
// ============================================

/**
 * Send OTP for signup (Step 1)
 */
export const sendSignupOTP = async (data: SignupRequest): Promise<ApiResponse> => {
  try {
    const response = await api.post<ApiResponse>('/api/otp/signup/send', {
      email: data.email,
      password: data.password,
      phone: data.phone,
      username: data.username,
      role: data.role || 'customer',
    });
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Verify OTP and create account (Step 2)
 */
export const verifySignupOTP = async (data: OTPVerifyRequest): Promise<ApiResponse<AuthResponse>> => {
  try {
    const response = await api.post<ApiResponse>('/api/otp/signup/verify', {
      email: data.email,
      otp_code: data.otpCode,
    });
    
    // Backend returns data nested: { success, message, data: { user, token } }
    const responseData = response.data;
    const nestedData = responseData.data as { user?: any; token?: string } | undefined;
    
    // Don't auto-login, just return success - user will be redirected to login
    return {
      success: responseData.success,
      message: responseData.message,
      data: nestedData ? {
        token: nestedData.token || '',
        user: nestedData.user,
      } : undefined,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

// ============================================
// OTP-BASED LOGIN
// ============================================

/**
 * Send OTP for login (Step 1)
 */
export const sendLoginOTP = async (email: string): Promise<ApiResponse> => {
  try {
    const response = await api.post<ApiResponse>('/api/otp/login/send', { email });
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Verify OTP and login (Step 2)
 */
export const verifyLoginOTP = async (data: OTPVerifyRequest): Promise<ApiResponse<AuthResponse>> => {
  try {
    const response = await api.post<ApiResponse>('/api/otp/login/verify', {
      email: data.email,
      otp_code: data.otpCode,
    });
    
    // Backend returns data nested: { success, message, data: { user, token } }
    const responseData = response.data;
    const nestedData = responseData.data as { user?: any; token?: string } | undefined;
    
    // Store auth data if successful
    if (responseData.success && nestedData?.token && nestedData?.user) {
      setAuthToken(nestedData.token);
      setStoredUser(nestedData.user);
    }
    
    return {
      success: responseData.success,
      message: responseData.message,
      data: nestedData ? {
        token: nestedData.token || '',
        user: nestedData.user,
      } : undefined,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

// ============================================
// FORGOT PASSWORD WITH OTP
// ============================================

/**
 * Send OTP for password reset (Step 1)
 */
export const sendForgotPasswordOTP = async (email: string): Promise<ApiResponse> => {
  try {
    const response = await api.post<ApiResponse>('/api/otp/forgot-password/send', { email });
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Verify OTP for password reset (Step 2)
 */
export const verifyForgotPasswordOTP = async (data: OTPVerifyRequest): Promise<ApiResponse> => {
  try {
    const response = await api.post<ApiResponse>('/api/otp/forgot-password/verify', {
      email: data.email,
      otp_code: data.otpCode,
    });
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Reset password after OTP verification (Step 3)
 */
export const resetPassword = async (data: ResetPasswordRequest): Promise<ApiResponse> => {
  try {
    const response = await api.post<ApiResponse>('/api/otp/forgot-password/reset', {
      email: data.email,
      otp_code: data.otpCode,
      new_password: data.newPassword,
    });
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

// ============================================
// RESEND OTP
// ============================================

/**
 * Resend OTP for any purpose
 */
export const resendOTP = async (
  email: string, 
  purpose: 'signup' | 'login' | 'forgot_password'
): Promise<ApiResponse> => {
  try {
    const response = await api.post<ApiResponse>('/api/otp/resend', { email, purpose });
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

// ============================================
// VALIDATION CHECKS
// ============================================

/**
 * Check if email already exists
 */
export const checkEmail = async (email: string): Promise<ApiResponse<{ exists: boolean }>> => {
  try {
    const response = await api.post<ApiResponse<{ exists: boolean }>>('/api/auth/check-email', { email });
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Check if phone already exists
 */
export const checkPhone = async (phone: string): Promise<ApiResponse<{ exists: boolean }>> => {
  try {
    const response = await api.post<ApiResponse<{ exists: boolean }>>('/api/auth/check-phone', { phone });
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

// ============================================
// PROFILE MANAGEMENT
// ============================================

interface ProfileApiResponse extends ApiResponse {
  user?: User;
}

/**
 * Get current user profile
 */
export const getCurrentUser = async (): Promise<ApiResponse<{ user: User }>> => {
  try {
    const response = await api.get<ProfileApiResponse>('/api/auth/me');
    
    // Backend may return user at root level or in data
    const user = response.data.user || (response.data.data as { user?: User })?.user;
    if (response.data.success && user) {
      setStoredUser(user);
    }
    
    return {
      ...response.data,
      data: user ? { user } : undefined,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Update user profile
 */
export const updateProfile = async (data: UpdateProfileRequest): Promise<ApiResponse<{ user: User }>> => {
  try {
    const response = await api.put<ProfileApiResponse>('/api/auth/profile', {
      phone: data.phone,
      username: data.username,
      date_of_birth: data.dateOfBirth,
      gender: data.gender,
      preferred_language: data.preferredLanguage,
    });
    
    // Backend may return user at root level or in data
    const user = response.data.user || (response.data.data as { user?: User })?.user;
    if (response.data.success && user) {
      setStoredUser(user);
    }
    
    return {
      ...response.data,
      data: user ? { user } : undefined,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Change password
 */
export const changePassword = async (data: ChangePasswordRequest): Promise<ApiResponse> => {
  try {
    const response = await api.post<ApiResponse>('/api/auth/change-password', data);
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

// ============================================
// PROFILE IMAGE
// ============================================

/**
 * Upload profile image
 */
export const uploadProfileImage = async (file: File): Promise<ApiResponse<{ avatarUrl: string }>> => {
  try {
    const formData = new FormData();
    formData.append('image', file);
    
    const response = await api.post<ApiResponse<{ avatarUrl: string }>>('/api/upload/profile-image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Delete profile image
 */
export const deleteProfileImage = async (): Promise<ApiResponse> => {
  try {
    const response = await api.delete<ApiResponse>('/api/upload/profile-image');
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

export default {
  // Password-based auth
  signup,
  login,
  logout,
  
  // OTP signup
  sendSignupOTP,
  verifySignupOTP,
  
  // OTP login
  sendLoginOTP,
  verifyLoginOTP,
  
  // Forgot password
  sendForgotPasswordOTP,
  verifyForgotPasswordOTP,
  resetPassword,
  
  // Utility
  resendOTP,
  checkEmail,
  checkPhone,
  
  // Profile
  getCurrentUser,
  updateProfile,
  changePassword,
  uploadProfileImage,
  deleteProfileImage,
};
