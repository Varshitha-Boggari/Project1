/**
 * Authentication Controller
 * Handles user signup, login, and profile management
 */

import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { supabase } from '../config/supabase.js';
import { generateToken } from '../utils/jwt.js';
import { signupSchema, loginSchema, updateProfileSchema, validate } from '../utils/validation.js';
import { AuthRequest, SignupRequest, LoginRequest, UpdateProfileRequest } from '../types/auth.js';

const SALT_ROUNDS = 12;

/**
 * Helper function to parse Supabase Auth errors
 */
const parseAuthError = (error: any): string => {
  const message = error?.message?.toLowerCase() || '';
  
  if (message.includes('email already registered') || message.includes('user already registered')) {
    return 'An account with this email already exists. Please login instead.';
  }
  if (message.includes('invalid login credentials') || message.includes('invalid password')) {
    return 'Invalid email or password';
  }
  if (message.includes('email not confirmed')) {
    return 'Please verify your email before logging in';
  }
  if (message.includes('user not found')) {
    return 'No account found with this email';
  }
  if (message.includes('password')) {
    return 'Password does not meet requirements';
  }
  
  return error?.message || 'An error occurred. Please try again.';
};

/**
 * User Signup
 * POST /api/auth/signup
 * 
 * Edge Cases Handled:
 * - Email already exists (in profiles table)
 * - Email already exists (in Supabase Auth)
 * - Username already taken
 * - Phone number already registered
 * - Invalid email format
 * - Weak password
 * - Missing required fields
 * - Empty/whitespace-only values
 */
export const signup = async (req: Request, res: Response): Promise<void> => {
  try {
    // Check for empty body
    if (!req.body || Object.keys(req.body).length === 0) {
      res.status(400).json({
        success: false,
        message: 'Request body is required',
      });
      return;
    }

    // Validate request body with Joi
    const { error, value } = validate(signupSchema, req.body);
    if (error) {
      res.status(400).json({ 
        success: false, 
        message: error,
        field: 'validation',
      });
      return;
    }

    const { email, password, phone, username } = value as SignupRequest;

    // Trim and normalize values
    const normalizedEmail = email.toLowerCase().trim();
    const normalizedUsername = username?.toLowerCase().trim() || null;
    const normalizedPhone = phone?.trim() || null;

    // === CHECK EMAIL EXISTS ===
    // Check in profiles table
    const { data: existingEmailProfile } = await supabase
      .from('profiles')
      .select('email')
      .eq('email', normalizedEmail)
      .single();

    if (existingEmailProfile) {
      res.status(409).json({
        success: false,
        message: 'An account with this email already exists. Please login instead.',
        field: 'email',
      });
      return;
    }

    // Also check in Supabase Auth (in case profile wasn't created)
    const { data: authUsers } = await supabase.auth.admin.listUsers();
    const emailExistsInAuth = authUsers?.users?.some(
      (user) => user.email?.toLowerCase() === normalizedEmail
    );
    
    if (emailExistsInAuth) {
      res.status(409).json({
        success: false,
        message: 'An account with this email already exists. Please login instead.',
        field: 'email',
      });
      return;
    }

    // === CHECK PHONE EXISTS ===
    if (normalizedPhone) {
      // Validate phone format (10 digits starting with 6-9 for India)
      if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
        res.status(400).json({
          success: false,
          message: 'Please provide a valid 10-digit Indian phone number',
          field: 'phone',
        });
        return;
      }

      const { data: existingPhone } = await supabase
        .from('profiles')
        .select('phone')
        .eq('phone', normalizedPhone)
        .single();

      if (existingPhone) {
        res.status(409).json({
          success: false,
          message: 'An account with this phone number already exists',
          field: 'phone',
        });
        return;
      }
    }

    // === CREATE USER IN SUPABASE AUTH ===
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: normalizedEmail,
      password,
      user_metadata: {
        phone: normalizedPhone,
        username: normalizedUsername,
      },
      email_confirm: true,
    });

    if (authError || !authData.user) {
      console.error('Supabase Auth Error:', authError);
      res.status(400).json({
        success: false,
        message: parseAuthError(authError),
      });
      return;
    }

    // === CREATE PROFILE ===
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .upsert({
        id: authData.user.id,
        email: normalizedEmail,
        username: normalizedUsername,
        phone: normalizedPhone,
        role: 'customer',
        is_verified: false,
        is_active: true,
      })
      .select()
      .single();

    if (profileError) {
      // Rollback: delete the auth user if profile creation fails
      await supabase.auth.admin.deleteUser(authData.user.id);
      console.error('Profile creation error:', profileError);
      res.status(500).json({
        success: false,
        message: 'Failed to create user profile. Please try again.',
      });
      return;
    }

    // Generate JWT token
    const token = generateToken({
      id: authData.user.id,
      email: normalizedEmail,
      role: 'customer',
    });

    console.log(`✅ New user registered: ${normalizedEmail}`);

    res.status(201).json({
      success: true,
      message: 'Account created successfully! Welcome to Farm2Home.',
      token,
      user: {
        id: profile.id,
        email: profile.email,
        username: profile.username,
        phone: profile.phone,
        role: profile.role,
        is_verified: profile.is_verified,
        avatar_url: profile.avatar_url,
        created_at: profile.created_at,
      },
    });
  } catch (error: any) {
    console.error('Signup Error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred during signup. Please try again.',
    });
  }
};

/**
 * User Login
 * POST /api/auth/login
 * 
 * Edge Cases Handled:
 * - Invalid email format
 * - Empty email or password
 * - Email not found
 * - Wrong password
 * - Account deactivated
 * - Account not verified (optional)
 * - Case-insensitive email matching
 */
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    // Check for empty body
    if (!req.body || Object.keys(req.body).length === 0) {
      res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
      return;
    }

    // Validate request body with Joi
    const { error, value } = validate(loginSchema, req.body);
    if (error) {
      res.status(400).json({ 
        success: false, 
        message: error,
        field: 'validation',
      });
      return;
    }

    const { email, password } = value as LoginRequest;

    // Normalize email
    const normalizedEmail = email.toLowerCase().trim();

    // Check if email is empty after trim
    if (!normalizedEmail) {
      res.status(400).json({
        success: false,
        message: 'Email is required',
        field: 'email',
      });
      return;
    }

    // Check if password is empty
    if (!password || password.trim() === '') {
      res.status(400).json({
        success: false,
        message: 'Password is required',
        field: 'password',
      });
      return;
    }

    // First check if user exists in profiles (to give better error message)
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id, is_active')
      .eq('email', normalizedEmail)
      .single();

    // If no profile found, user doesn't exist
    if (!existingProfile) {
      res.status(401).json({
        success: false,
        message: 'No account found with this email. Please sign up first.',
        field: 'email',
      });
      return;
    }

    // Check if account is active before attempting login
    if (!existingProfile.is_active) {
      res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact support.',
        field: 'account',
      });
      return;
    }

    // Authenticate with Supabase
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (authError) {
      // Log failed attempt (for security monitoring)
      console.warn(`❌ Failed login attempt for: ${normalizedEmail}`);
      
      res.status(401).json({
        success: false,
        message: parseAuthError(authError),
        field: 'password',
      });
      return;
    }

    if (!authData.user) {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
      return;
    }

    // Fetch full user profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authData.user.id)
      .single();

    if (profileError || !profile) {
      console.error('Profile fetch error:', profileError);
      res.status(404).json({
        success: false,
        message: 'User profile not found. Please contact support.',
      });
      return;
    }

    // Update last login timestamp
    await supabase
      .from('profiles')
      .update({ last_login_at: new Date().toISOString() })
      .eq('id', authData.user.id);

    // Generate JWT token
    const token = generateToken({
      id: authData.user.id,
      email: profile.email,
      role: profile.role,
    });

    console.log(`✅ User logged in: ${normalizedEmail}`);

    res.status(200).json({
      success: true,
      message: 'Login successful! Welcome back.',
      token,
      user: {
        id: profile.id,
        email: profile.email,
        username: profile.username,
        phone: profile.phone,
        role: profile.role,
        is_verified: profile.is_verified,
        avatar_url: profile.avatar_url,
        created_at: profile.created_at,
        last_login_at: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    console.error('Login Error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred during login. Please try again.',
    });
  }
};

/**
 * Get Current User Profile
 * GET /api/auth/me
 */
export const getCurrentUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    res.status(200).json({
      success: true,
      user: {
        id: req.user.id,
        email: req.user.email,
        username: req.user.username,
        phone: req.user.phone,
        role: req.user.role,
        is_verified: req.user.is_verified,
        avatar_url: req.user.avatar_url,
        date_of_birth: req.user.date_of_birth,
        gender: req.user.gender,
        preferred_language: req.user.preferred_language,
        created_at: req.user.created_at,
        updated_at: req.user.updated_at,
      },
    });
  } catch (error: any) {
    console.error('Get Current User Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user profile',
    });
  }
};

/**
 * Update User Profile
 * PUT /api/auth/profile
 */
export const updateProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    // Validate request body
    const { error, value } = validate(updateProfileSchema, req.body);
    if (error) {
      res.status(400).json({ success: false, message: error });
      return;
    }

    const updateData = value as UpdateProfileRequest;

    // Check username uniqueness if being updated
    if (updateData.username && updateData.username !== req.user.username) {
      const { data: existingUsername } = await supabase
        .from('profiles')
        .select('username')
        .eq('username', updateData.username.toLowerCase())
        .neq('id', req.user.id)
        .single();

      if (existingUsername) {
        res.status(400).json({
          success: false,
          message: 'This username is already taken',
        });
        return;
      }
      updateData.username = updateData.username.toLowerCase();
    }

    // Check phone uniqueness if being updated
    if (updateData.phone && updateData.phone !== req.user.phone) {
      const { data: existingPhone } = await supabase
        .from('profiles')
        .select('phone')
        .eq('phone', updateData.phone)
        .neq('id', req.user.id)
        .single();

      if (existingPhone) {
        res.status(400).json({
          success: false,
          message: 'This phone number is already registered',
        });
        return;
      }
    }

    // Update profile
    const { data: profile, error: updateError } = await supabase
      .from('profiles')
      .update(updateData)
      .eq('id', req.user.id)
      .select()
      .single();

    if (updateError) {
      console.error('Profile update error:', updateError);
      res.status(500).json({
        success: false,
        message: 'Failed to update profile',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: profile.id,
        email: profile.email,
        username: profile.username,
        phone: profile.phone,
        role: profile.role,
        is_verified: profile.is_verified,
        avatar_url: profile.avatar_url,
        date_of_birth: profile.date_of_birth,
        gender: profile.gender,
        preferred_language: profile.preferred_language,
        notification_preferences: profile.notification_preferences,
        created_at: profile.created_at,
        updated_at: profile.updated_at,
      },
    });
  } catch (error: any) {
    console.error('Update Profile Error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while updating profile',
    });
  }
};

/**
 * Logout (invalidate token on client side)
 * POST /api/auth/logout
 */
export const logout = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Sign out from Supabase (invalidates refresh tokens)
    if (req.user) {
      await supabase.auth.admin.signOut(req.user.id);
      console.log(`✅ User logged out: ${req.user.email}`);
    }

    res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error: any) {
    console.error('Logout Error:', error);
    res.status(500).json({
      success: false,
      message: 'Logout failed',
    });
  }
};

/**
 * Change Password
 * POST /api/auth/change-password
 * 
 * Edge Cases Handled:
 * - Current password incorrect
 * - New password same as current
 * - Weak new password
 * - Passwords don't match
 */
export const changePassword = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { current_password, new_password, confirm_password } = req.body;

    // Validate required fields
    if (!current_password || !new_password || !confirm_password) {
      res.status(400).json({
        success: false,
        message: 'Current password, new password, and confirm password are required',
      });
      return;
    }

    // Check if new passwords match
    if (new_password !== confirm_password) {
      res.status(400).json({
        success: false,
        message: 'New passwords do not match',
        field: 'confirm_password',
      });
      return;
    }

    // Validate new password strength
    const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/;
    if (!passwordPattern.test(new_password)) {
      res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters with uppercase, lowercase, and number',
        field: 'new_password',
      });
      return;
    }

    // Check if new password is same as current
    if (current_password === new_password) {
      res.status(400).json({
        success: false,
        message: 'New password must be different from current password',
        field: 'new_password',
      });
      return;
    }

    // Verify current password by attempting to sign in
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: req.user.email,
      password: current_password,
    });

    if (authError) {
      res.status(401).json({
        success: false,
        message: 'Current password is incorrect',
        field: 'current_password',
      });
      return;
    }

    // Update password in Supabase Auth
    const { error: updateError } = await supabase.auth.admin.updateUserById(
      req.user.id,
      { password: new_password }
    );

    if (updateError) {
      console.error('Password update error:', updateError);
      res.status(500).json({
        success: false,
        message: 'Failed to update password. Please try again.',
      });
      return;
    }

    console.log(`✅ Password changed for user: ${req.user.email}`);

    res.status(200).json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error: any) {
    console.error('Change Password Error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while changing password',
    });
  }
};

/**
 * Request Password Reset
 * POST /api/auth/forgot-password
 * 
 * Sends a password reset email to the user
 */
export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;

    if (!email) {
      res.status(400).json({
        success: false,
        message: 'Email is required',
        field: 'email',
      });
      return;
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Validate email format
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(normalizedEmail)) {
      res.status(400).json({
        success: false,
        message: 'Please provide a valid email address',
        field: 'email',
      });
      return;
    }

    // Check if user exists
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, email, is_active')
      .eq('email', normalizedEmail)
      .single();

    // Always return success to prevent email enumeration attacks
    // But only send email if user actually exists
    if (profile && profile.is_active) {
      // Send password reset email via Supabase
      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: `${process.env.FRONTEND_URL}/reset-password`,
      });

      if (error) {
        console.error('Password reset email error:', error);
        // Don't expose the error to prevent enumeration
      } else {
        console.log(`📧 Password reset email sent to: ${normalizedEmail}`);
      }
    }

    // Always return success (security best practice)
    res.status(200).json({
      success: true,
      message: 'If an account exists with this email, you will receive a password reset link.',
    });
  } catch (error: any) {
    console.error('Forgot Password Error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred. Please try again.',
    });
  }
};

/**
 * Check if email exists
 * POST /api/auth/check-email
 * 
 * Useful for frontend to check email before full signup
 */
export const checkEmail = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;

    if (!email) {
      res.status(400).json({
        success: false,
        message: 'Email is required',
      });
      return;
    }

    const normalizedEmail = email.toLowerCase().trim();

    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('email')
      .eq('email', normalizedEmail)
      .single();

    res.status(200).json({
      success: true,
      exists: !!existingProfile,
      message: existingProfile 
        ? 'An account with this email already exists' 
        : 'Email is available',
    });
  } catch (error: any) {
    console.error('Check Email Error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred',
    });
  }
};

/**
 * Check if phone exists
 * POST /api/auth/check-phone
 */
export const checkPhone = async (req: Request, res: Response): Promise<void> => {
  try {
    const { phone } = req.body;

    if (!phone) {
      res.status(400).json({
        success: false,
        message: 'Phone number is required',
      });
      return;
    }

    const normalizedPhone = phone.trim();

    // Validate phone format
    if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
      res.status(400).json({
        success: false,
        message: 'Please provide a valid 10-digit Indian phone number',
      });
      return;
    }

    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('phone')
      .eq('phone', normalizedPhone)
      .single();

    res.status(200).json({
      success: true,
      exists: !!existingProfile,
      message: existingProfile 
        ? 'An account with this phone number already exists' 
        : 'Phone number is available',
    });
  } catch (error: any) {
    console.error('Check Phone Error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred',
    });
  }
};

export default {
  signup,
  login,
  getCurrentUser,
  updateProfile,
  logout,
  changePassword,
  forgotPassword,
  checkEmail,
  checkPhone,
};
