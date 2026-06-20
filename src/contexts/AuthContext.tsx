/**
 * Authentication Context
 * Global auth state management for the application
 */

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { 
  User, 
  getStoredUser, 
  getAuthToken, 
  clearAuthData,
  setStoredUser,
  setAuthToken
} from '@/lib/api';
import { 
  login as apiLogin, 
  logout as apiLogout, 
  getCurrentUser,
  LoginRequest,
  SignupRequest,
  sendSignupOTP as apiSendSignupOTP,
  verifySignupOTP as apiVerifySignupOTP,
  sendLoginOTP as apiSendLoginOTP,
  verifyLoginOTP as apiVerifyLoginOTP,
  sendForgotPasswordOTP as apiSendForgotPasswordOTP,
  verifyForgotPasswordOTP as apiVerifyForgotPasswordOTP,
  resetPassword as apiResetPassword,
  resendOTP as apiResendOTP,
  updateProfile as apiUpdateProfile,
  uploadProfileImage as apiUploadProfileImage,
  deleteProfileImage as apiDeleteProfileImage,
  OTPVerifyRequest,
  ResetPasswordRequest,
  UpdateProfileRequest,
} from '@/services/auth';
import { toast } from 'sonner';

// ============================================
// TYPES
// ============================================

export interface AuthResult {
  success: boolean;
  error?: string;
}

interface AuthContextType {
  // State
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  
  // Password-based auth
  login: (data: LoginRequest) => Promise<AuthResult>;
  logout: () => Promise<void>;
  
  // OTP-based signup
  sendSignupOTP: (data: SignupRequest) => Promise<boolean>;
  verifySignupOTP: (data: OTPVerifyRequest) => Promise<boolean>;
  
  // OTP-based login
  sendLoginOTP: (email: string) => Promise<boolean>;
  verifyLoginOTP: (data: OTPVerifyRequest) => Promise<boolean>;
  
  // Forgot password
  sendForgotPasswordOTP: (email: string) => Promise<boolean>;
  verifyForgotPasswordOTP: (data: OTPVerifyRequest) => Promise<boolean>;
  resetPassword: (data: ResetPasswordRequest) => Promise<boolean>;
  
  // Profile management
  updateProfile: (data: UpdateProfileRequest) => Promise<boolean>;
  uploadProfileImage: (file: File) => Promise<boolean>;
  deleteProfileImage: () => Promise<boolean>;
  
  // Utility
  resendOTP: (email: string, purpose: 'signup' | 'login' | 'forgot_password') => Promise<boolean>;
  refreshUser: () => Promise<void>;
  updateUser: (user: User) => void;
}

// ============================================
// CONTEXT
// ============================================

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ============================================
// PROVIDER
// ============================================

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check for existing auth on mount
  useEffect(() => {
    const initAuth = async () => {
      const token = getAuthToken();
      const storedUser = getStoredUser();
      
      if (token && storedUser) {
        setUser(storedUser);
        // Optionally refresh user data from server
        try {
          const response = await getCurrentUser();
          if (response.success && response.data) {
            setUser(response.data.user);
          }
        } catch {
          // Token might be expired, clear auth
          clearAuthData();
          setUser(null);
        }
      }
      
      setIsLoading(false);
    };

    initAuth();
  }, []);

  // ============================================
  // PASSWORD-BASED AUTH
  // ============================================

  const login = useCallback(async (data: LoginRequest): Promise<AuthResult> => {
    try {
      setIsLoading(true);
      const response = await apiLogin(data);
      
      if (response.success && response.data) {
        setUser(response.data.user);
        toast.success('Welcome back!', {
          description: `Logged in as ${response.data.user.email}`,
        });
        return { success: true };
      }
      
      const errorMessage = response.message || 'Login failed';
      toast.error('Login failed', { description: errorMessage });
      return { success: false, error: errorMessage };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Login failed';
      toast.error('Login failed', { description: message });
      return { success: false, error: message };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await apiLogout();
    } finally {
      setUser(null);
      toast.success('Logged out successfully');
    }
  }, []);

  // ============================================
  // OTP-BASED SIGNUP
  // ============================================

  const sendSignupOTP = useCallback(async (data: SignupRequest): Promise<boolean> => {
    try {
      setIsLoading(true);
      const response = await apiSendSignupOTP(data);
      
      if (response.success) {
        toast.success('OTP Sent!', {
          description: `Check your email ${data.email}`,
        });
        return true;
      }
      
      toast.error('Failed to send OTP', { description: response.message });
      return false;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to send OTP';
      toast.error('Error', { description: message });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const verifySignupOTP = useCallback(async (data: OTPVerifyRequest): Promise<boolean> => {
    try {
      setIsLoading(true);
      const response = await apiVerifySignupOTP(data);
      
      if (response.success) {
        // Auto-login if token and user are returned (needed for farmer onboarding)
        if (response.data?.token && response.data?.user) {
          setAuthToken(response.data.token);
          setStoredUser(response.data.user);
          setUser(response.data.user);
        }
        
        const isFarmer = response.data?.user?.role === 'farmer';
        toast.success('Account created successfully!', {
          description: isFarmer
            ? 'Complete your farm setup to get started.'
            : 'Please login with your credentials.',
        });
        return true;
      }
      
      toast.error('Verification failed', { description: response.message });
      return false;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Verification failed';
      toast.error('Error', { description: message });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ============================================
  // OTP-BASED LOGIN
  // ============================================

  const sendLoginOTP = useCallback(async (email: string): Promise<boolean> => {
    try {
      setIsLoading(true);
      const response = await apiSendLoginOTP(email);
      
      if (response.success) {
        toast.success('OTP Sent!', {
          description: `Check your email ${email}`,
        });
        return true;
      }
      
      toast.error('Failed to send OTP', { description: response.message });
      return false;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to send OTP';
      toast.error('Error', { description: message });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const verifyLoginOTP = useCallback(async (data: OTPVerifyRequest): Promise<boolean> => {
    try {
      setIsLoading(true);
      const response = await apiVerifyLoginOTP(data);
      
      if (response.success && response.data) {
        setUser(response.data.user);
        toast.success('Welcome back!', {
          description: `Logged in as ${response.data.user.email}`,
        });
        return true;
      }
      
      toast.error('Verification failed', { description: response.message });
      return false;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Verification failed';
      toast.error('Error', { description: message });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ============================================
  // FORGOT PASSWORD
  // ============================================

  const sendForgotPasswordOTP = useCallback(async (email: string): Promise<boolean> => {
    try {
      setIsLoading(true);
      const response = await apiSendForgotPasswordOTP(email);
      
      if (response.success) {
        toast.success('OTP Sent!', {
          description: 'If an account exists, you will receive an OTP.',
        });
        return true;
      }
      
      return true; // Don't reveal if email exists
    } catch {
      toast.success('OTP Sent!', {
        description: 'If an account exists, you will receive an OTP.',
      });
      return true;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const verifyForgotPasswordOTP = useCallback(async (data: OTPVerifyRequest): Promise<boolean> => {
    try {
      setIsLoading(true);
      const response = await apiVerifyForgotPasswordOTP(data);
      
      if (response.success) {
        toast.success('OTP Verified!', {
          description: 'You can now reset your password.',
        });
        return true;
      }
      
      toast.error('Verification failed', { description: response.message });
      return false;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Verification failed';
      toast.error('Error', { description: message });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const resetPassword = useCallback(async (data: ResetPasswordRequest): Promise<boolean> => {
    try {
      setIsLoading(true);
      const response = await apiResetPassword(data);
      
      if (response.success) {
        toast.success('Password Reset!', {
          description: 'You can now login with your new password.',
        });
        return true;
      }
      
      toast.error('Reset failed', { description: response.message });
      return false;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Reset failed';
      toast.error('Error', { description: message });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ============================================
  // UTILITY
  // ============================================

  const resendOTP = useCallback(async (
    email: string, 
    purpose: 'signup' | 'login' | 'forgot_password'
  ): Promise<boolean> => {
    try {
      setIsLoading(true);
      const response = await apiResendOTP(email, purpose);
      
      if (response.success) {
        toast.success('OTP Resent!', {
          description: `Check your email ${email}`,
        });
        return true;
      }
      
      toast.error('Failed to resend', { description: response.message });
      return false;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to resend OTP';
      toast.error('Error', { description: message });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshUser = useCallback(async (): Promise<void> => {
    try {
      const response = await getCurrentUser();
      if (response.success && response.data) {
        setUser(response.data.user);
      }
    } catch {
      // Silent fail
    }
  }, []);

  const updateUser = useCallback((updatedUser: User): void => {
    setUser(updatedUser);
    setStoredUser(updatedUser);
  }, []);

  // ============================================
  // PROFILE MANAGEMENT
  // ============================================

  const updateProfile = useCallback(async (data: UpdateProfileRequest): Promise<boolean> => {
    try {
      setIsLoading(true);
      const response = await apiUpdateProfile(data);
      
      if (response.success && response.data) {
        setUser(response.data.user);
        setStoredUser(response.data.user);
        toast.success('Profile Updated!', {
          description: 'Your profile has been updated successfully.',
        });
        return true;
      }
      
      toast.error('Update failed', { description: response.message });
      return false;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update profile';
      toast.error('Error', { description: message });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const uploadProfileImage = useCallback(async (file: File): Promise<boolean> => {
    try {
      const response = await apiUploadProfileImage(file);
      
      // Backend returns { success: true, avatar_url: "...", user: {...} } at root level
      if (response.success) {
        // Refresh user to get updated profile image
        await refreshUser();
        toast.success('Photo Uploaded!', {
          description: 'Your profile photo has been updated.',
        });
        return true;
      }
      
      toast.error('Upload failed', { description: response.message });
      return false;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to upload image';
      toast.error('Error', { description: message });
      return false;
    }
  }, [refreshUser]);

  const deleteProfileImage = useCallback(async (): Promise<boolean> => {
    try {
      const response = await apiDeleteProfileImage();
      
      if (response.success) {
        // Refresh user to remove profile image
        await refreshUser();
        toast.success('Photo Removed!', {
          description: 'Your profile photo has been removed.',
        });
        return true;
      }
      
      toast.error('Delete failed', { description: response.message });
      return false;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete image';
      toast.error('Error', { description: message });
      return false;
    }
  }, [refreshUser]);

  // ============================================
  // CONTEXT VALUE
  // ============================================

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    logout,
    sendSignupOTP,
    verifySignupOTP,
    sendLoginOTP,
    verifyLoginOTP,
    sendForgotPasswordOTP,
    verifyForgotPasswordOTP,
    resetPassword,
    updateProfile,
    uploadProfileImage,
    deleteProfileImage,
    resendOTP,
    refreshUser,
    updateUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// ============================================
// HOOK
// ============================================

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
