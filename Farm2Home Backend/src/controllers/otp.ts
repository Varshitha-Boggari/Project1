/**
 * OTP Controller
 * Handles OTP-based operations for signup, login, and password reset
 */

import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { supabase } from '../config/supabase.js';
import { generateToken } from '../utils/jwt.js';
import { 
  sendOTP, 
  verifyOTP, 
  getOTPStatus, 
  getVerifiedOTPData, 
  deleteOTPRecord,
  OTPPurpose 
} from '../services/otp.js';
import { 
  signupSchema, 
  loginSchema, 
  validate 
} from '../utils/validation.js';
import Joi from 'joi';

const SALT_ROUNDS = 12;

// ============================================
// VALIDATION SCHEMAS
// ============================================

const emailOnlySchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Please enter a valid email address',
    'any.required': 'Email is required',
  }),
});

const otpVerifySchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Please enter a valid email address',
    'any.required': 'Email is required',
  }),
  otpCode: Joi.string().pattern(/^[0-9]{4,8}$/).messages({
    'string.pattern.base': 'OTP must be 4-8 digits',
  }),
  otp_code: Joi.string().pattern(/^[0-9]{4,8}$/).messages({
    'string.pattern.base': 'OTP must be 4-8 digits',
  }),
}).xor('otpCode', 'otp_code').messages({
  'object.xor': 'OTP code is required',
});

const resetPasswordSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Please enter a valid email address',
    'any.required': 'Email is required',
  }),
  otpCode: Joi.string().pattern(/^[0-9]{4,8}$/).messages({
    'string.pattern.base': 'OTP must be 4-8 digits',
  }),
  otp_code: Joi.string().pattern(/^[0-9]{4,8}$/).messages({
    'string.pattern.base': 'OTP must be 4-8 digits',
  }),
  newPassword: Joi.string().min(8).messages({
    'string.min': 'Password must be at least 8 characters',
  }),
  new_password: Joi.string().min(8).messages({
    'string.min': 'Password must be at least 8 characters',
  }),
}).xor('otpCode', 'otp_code').xor('newPassword', 'new_password').messages({
  'object.xor': 'OTP code and new password are required',
});

// ============================================
// SIGNUP WITH OTP
// ============================================

/**
 * Step 1: Send OTP for Signup
 * POST /api/otp/signup/send
 * 
 * User enters all details, we validate, store temporarily, and send OTP
 */
export const sendSignupOTP = async (req: Request, res: Response): Promise<void> => {
  try {
    // Validate signup data
    const { error, value } = validate(signupSchema, req.body);
    if (error) {
      res.status(400).json({ 
        success: false, 
        message: error,
        field: 'validation',
      });
      return;
    }

    const { email, password, phone, username } = value;
    const normalizedEmail = email.toLowerCase().trim();

    // Check if email already exists in profiles
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id, email')
      .eq('email', normalizedEmail)
      .limit(1);

    if (existingProfile && existingProfile.length > 0) {
      res.status(409).json({
        success: false,
        message: 'An account with this email already exists. Please login instead.',
        field: 'email',
      });
      return;
    }

    // Check if phone already exists (if provided)
    if (phone) {
      const { data: existingPhone } = await supabase
        .from('profiles')
        .select('id')
        .eq('phone', phone)
        .limit(1);

      if (existingPhone && existingPhone.length > 0) {
        res.status(409).json({
          success: false,
          message: 'This phone number is already registered',
          field: 'phone',
        });
        return;
      }
    }

    // Store user data with OTP (store plain password - Supabase will hash it)
    // Also store the intended role (customer or farmer) from the request
    const intendedRole = req.body.role === 'farmer' ? 'farmer' : 'customer';
    const userData = {
      email: normalizedEmail,
      password: password, // Store plain password - Supabase handles hashing
      phone: phone || null,
      username: username || null,
      role: intendedRole,
    };

    // Send OTP
    const result = await sendOTP(normalizedEmail, 'signup', userData);

    if (!result.success) {
      res.status(500).json(result);
      return;
    }

    res.status(200).json({
      success: true,
      message: 'OTP sent to your email. Please verify to complete registration.',
      expiresIn: result.expiresIn,
    });
  } catch (error) {
    console.error('❌ Error in sendSignupOTP:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred. Please try again.',
    });
  }
};

/**
 * Step 2: Verify OTP and Create Account
 * POST /api/otp/signup/verify
 * 
 * After OTP verification, create the account in Supabase
 */
export const verifySignupOTP = async (req: Request, res: Response): Promise<void> => {
  try {
    // Validate request
    const { error, value } = validate(otpVerifySchema, req.body);
    if (error) {
      res.status(400).json({ 
        success: false, 
        message: error,
        field: 'validation',
      });
      return;
    }

    const { email } = value;
    const otpCode = value.otpCode || value.otp_code; // Accept both naming conventions
    const normalizedEmail = email.toLowerCase().trim();

    // Verify OTP
    const verifyResult = await verifyOTP(normalizedEmail, otpCode, 'signup');

    if (!verifyResult.success) {
      res.status(400).json(verifyResult);
      return;
    }

    // Get stored user data
    const userData = verifyResult.data as {
      email: string;
      password: string;
      phone: string | null;
      username: string | null;
      role?: 'customer' | 'farmer';
    };

    if (!userData || !userData.password) {
      res.status(400).json({
        success: false,
        message: 'Invalid OTP session. Please start registration again.',
      });
      return;
    }

    // Create user in Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: userData.email,
      password: userData.password, // This is already hashed, but Supabase will re-hash
      email_confirm: true, // Auto-confirm since we verified via OTP
      user_metadata: {
        phone: userData.phone,
        username: userData.username,
      },
    });

    if (authError || !authData.user) {
      console.error('❌ Supabase Auth error:', authError);
      
      // Check for specific errors
      if (authError?.message?.includes('already registered')) {
        res.status(409).json({
          success: false,
          message: 'An account with this email already exists.',
          field: 'email',
        });
        return;
      }

      res.status(500).json({
        success: false,
        message: 'Failed to create account. Please try again.',
      });
      return;
    }

    // Update profile with additional info (trigger should have created it)
    const userRole = userData.role || 'customer';
    await supabase
      .from('profiles')
      .update({
        username: userData.username,
        phone: userData.phone,
        is_verified: true,
        role: userRole,
      })
      .eq('id', authData.user.id);

    // Delete OTP record
    await deleteOTPRecord(normalizedEmail, 'signup');

    // Generate JWT token
    const token = generateToken({
      id: authData.user.id,
      email: authData.user.email!,
      role: userRole,
    });

    res.status(201).json({
      success: true,
      message: userRole === 'farmer' 
        ? 'Account created! Please complete your farm profile.' 
        : 'Account created successfully!',
      data: {
        user: {
          id: authData.user.id,
          email: authData.user.email,
          phone: userData.phone,
          username: userData.username,
          role: userRole,
          isVerified: true,
        },
        token,
      },
    });
  } catch (error) {
    console.error('❌ Error in verifySignupOTP:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred. Please try again.',
    });
  }
};

// ============================================
// LOGIN WITH OTP
// ============================================

/**
 * Step 1: Send OTP for Login
 * POST /api/otp/login/send
 * 
 * User enters email, we check if account exists and send OTP
 */
export const sendLoginOTP = async (req: Request, res: Response): Promise<void> => {
  try {
    // Validate request
    const { error, value } = validate(emailOnlySchema, req.body);
    if (error) {
      res.status(400).json({ 
        success: false, 
        message: error,
        field: 'validation',
      });
      return;
    }

    const { email } = value;
    const normalizedEmail = email.toLowerCase().trim();

    // Check if account exists
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, email, is_active')
      .eq('email', normalizedEmail)
      .limit(1);

    if (!profile || profile.length === 0) {
      res.status(404).json({
        success: false,
        message: 'No account found with this email. Please sign up first.',
        field: 'email',
      });
      return;
    }

    // Check if account is active
    if (!profile[0].is_active) {
      res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact support.',
        field: 'email',
      });
      return;
    }

    // Send OTP
    const result = await sendOTP(normalizedEmail, 'login');

    if (!result.success) {
      res.status(500).json(result);
      return;
    }

    res.status(200).json({
      success: true,
      message: 'OTP sent to your email. Please verify to login.',
      expiresIn: result.expiresIn,
    });
  } catch (error) {
    console.error('❌ Error in sendLoginOTP:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred. Please try again.',
    });
  }
};

/**
 * Step 2: Verify OTP and Login
 * POST /api/otp/login/verify
 * 
 * After OTP verification, log the user in
 */
export const verifyLoginOTP = async (req: Request, res: Response): Promise<void> => {
  try {
    // Validate request
    const { error, value } = validate(otpVerifySchema, req.body);
    if (error) {
      res.status(400).json({ 
        success: false, 
        message: error,
        field: 'validation',
      });
      return;
    }

    const { email } = value;
    const otpCode = value.otpCode || value.otp_code; // Accept both naming conventions
    const normalizedEmail = email.toLowerCase().trim();

    // Verify OTP
    const verifyResult = await verifyOTP(normalizedEmail, otpCode, 'login');

    if (!verifyResult.success) {
      res.status(400).json(verifyResult);
      return;
    }

    // Get user profile
    const { data: profiles } = await supabase
      .from('profiles')
      .select('*')
      .eq('email', normalizedEmail)
      .limit(1);

    if (!profiles || profiles.length === 0) {
      res.status(404).json({
        success: false,
        message: 'Account not found.',
      });
      return;
    }

    const profile = profiles[0];

    // Update last login
    await supabase
      .from('profiles')
      .update({ last_login_at: new Date().toISOString() })
      .eq('id', profile.id);

    // Delete OTP record
    await deleteOTPRecord(normalizedEmail, 'login');

    // Generate JWT token
    const token = generateToken({
      id: profile.id,
      email: profile.email,
      role: profile.role,
    });

    res.status(200).json({
      success: true,
      message: 'Login successful!',
      data: {
        user: {
          id: profile.id,
          email: profile.email,
          phone: profile.phone,
          username: profile.username,
          avatarUrl: profile.avatar_url,
          role: profile.role,
          isVerified: profile.is_verified,
        },
        token,
      },
    });
  } catch (error) {
    console.error('❌ Error in verifyLoginOTP:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred. Please try again.',
    });
  }
};

// ============================================
// FORGOT PASSWORD WITH OTP
// ============================================

/**
 * Step 1: Send OTP for Password Reset
 * POST /api/otp/forgot-password/send
 */
export const sendForgotPasswordOTP = async (req: Request, res: Response): Promise<void> => {
  try {
    // Validate request
    const { error, value } = validate(emailOnlySchema, req.body);
    if (error) {
      res.status(400).json({ 
        success: false, 
        message: error,
        field: 'validation',
      });
      return;
    }

    const { email } = value;
    const normalizedEmail = email.toLowerCase().trim();

    // Check if account exists
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, email, is_active')
      .eq('email', normalizedEmail)
      .limit(1);

    if (!profile || profile.length === 0) {
      // Don't reveal if email exists for security
      res.status(200).json({
        success: true,
        message: 'If an account exists with this email, you will receive an OTP.',
      });
      return;
    }

    // Check if account is active
    if (!profile[0].is_active) {
      res.status(200).json({
        success: true,
        message: 'If an account exists with this email, you will receive an OTP.',
      });
      return;
    }

    // Send OTP
    const result = await sendOTP(normalizedEmail, 'forgot_password');

    // Always return success to not reveal if email exists
    res.status(200).json({
      success: true,
      message: 'If an account exists with this email, you will receive an OTP.',
      expiresIn: result.expiresIn,
    });
  } catch (error) {
    console.error('❌ Error in sendForgotPasswordOTP:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred. Please try again.',
    });
  }
};

/**
 * Step 2: Verify OTP for Password Reset
 * POST /api/otp/forgot-password/verify
 * 
 * Just verify the OTP, don't reset password yet
 */
export const verifyForgotPasswordOTP = async (req: Request, res: Response): Promise<void> => {
  try {
    // Validate request
    const { error, value } = validate(otpVerifySchema, req.body);
    if (error) {
      res.status(400).json({ 
        success: false, 
        message: error,
        field: 'validation',
      });
      return;
    }

    const { email } = value;
    const otpCode = value.otpCode || value.otp_code; // Accept both naming conventions
    const normalizedEmail = email.toLowerCase().trim();

    // Verify OTP
    const verifyResult = await verifyOTP(normalizedEmail, otpCode, 'forgot_password');

    if (!verifyResult.success) {
      res.status(400).json(verifyResult);
      return;
    }

    res.status(200).json({
      success: true,
      message: 'OTP verified. You can now reset your password.',
    });
  } catch (error) {
    console.error('❌ Error in verifyForgotPasswordOTP:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred. Please try again.',
    });
  }
};

/**
 * Step 3: Reset Password after OTP Verification
 * POST /api/otp/forgot-password/reset
 */
export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    // Validate request
    const { error, value } = validate(resetPasswordSchema, req.body);
    if (error) {
      res.status(400).json({ 
        success: false, 
        message: error,
        field: 'validation',
      });
      return;
    }

    const { email } = value;
    const otpCode = value.otpCode || value.otp_code; // Accept both naming conventions
    const newPassword = value.newPassword || value.new_password; // Accept both naming conventions
    const normalizedEmail = email.toLowerCase().trim();

    // Check if OTP was recently verified
    const status = await getOTPStatus(normalizedEmail, 'forgot_password');

    if (!status.isVerified) {
      res.status(400).json({
        success: false,
        message: 'Please verify OTP first before resetting password.',
      });
      return;
    }

    // Get user from Supabase Auth
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', normalizedEmail)
      .limit(1);

    if (!profiles || profiles.length === 0) {
      res.status(404).json({
        success: false,
        message: 'Account not found.',
      });
      return;
    }

    // Update password in Supabase Auth
    const { error: updateError } = await supabase.auth.admin.updateUserById(
      profiles[0].id,
      { password: newPassword }
    );

    if (updateError) {
      console.error('❌ Error updating password:', updateError);
      res.status(500).json({
        success: false,
        message: 'Failed to reset password. Please try again.',
      });
      return;
    }

    // Delete OTP record
    await deleteOTPRecord(normalizedEmail, 'forgot_password');

    res.status(200).json({
      success: true,
      message: 'Password reset successfully! You can now login with your new password.',
    });
  } catch (error) {
    console.error('❌ Error in resetPassword:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred. Please try again.',
    });
  }
};

// ============================================
// RESEND OTP
// ============================================

/**
 * Resend OTP
 * POST /api/otp/resend
 */
export const resendOTP = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, purpose } = req.body;

    if (!email || !purpose) {
      res.status(400).json({
        success: false,
        message: 'Email and purpose are required',
      });
      return;
    }

    if (!['signup', 'login', 'forgot_password'].includes(purpose)) {
      res.status(400).json({
        success: false,
        message: 'Invalid purpose. Must be signup, login, or forgot_password',
      });
      return;
    }

    const normalizedEmail = email.toLowerCase().trim();

    // For signup, we need the stored user data
    if (purpose === 'signup') {
      const storedData = await getVerifiedOTPData(normalizedEmail, 'signup');
      const result = await sendOTP(normalizedEmail, purpose as OTPPurpose, storedData || undefined);
      
      res.status(result.success ? 200 : 500).json(result);
      return;
    }

    // For login and forgot_password, just send new OTP
    const result = await sendOTP(normalizedEmail, purpose as OTPPurpose);
    
    res.status(result.success ? 200 : 500).json(result);
  } catch (error) {
    console.error('❌ Error in resendOTP:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred. Please try again.',
    });
  }
};

// ============================================
// OTP STATUS CHECK
// ============================================

/**
 * Check OTP Status
 * GET /api/otp/status/:email/:purpose
 */
export const checkOTPStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, purpose } = req.params;

    if (!email || !purpose) {
      res.status(400).json({
        success: false,
        message: 'Email and purpose are required',
      });
      return;
    }

    const purposeStr = String(purpose);
    const emailStr = String(email);

    if (!['signup', 'login', 'forgot_password'].includes(purposeStr)) {
      res.status(400).json({
        success: false,
        message: 'Invalid purpose',
      });
      return;
    }

    const status = await getOTPStatus(emailStr, purposeStr as OTPPurpose);

    res.status(200).json({
      success: true,
      data: status,
    });
  } catch (error) {
    console.error('❌ Error in checkOTPStatus:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred.',
    });
  }
};

export default {
  sendSignupOTP,
  verifySignupOTP,
  sendLoginOTP,
  verifyLoginOTP,
  sendForgotPasswordOTP,
  verifyForgotPasswordOTP,
  resetPassword,
  resendOTP,
  checkOTPStatus,
};
