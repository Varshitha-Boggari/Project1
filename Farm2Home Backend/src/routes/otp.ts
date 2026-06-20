/**
 * OTP Routes
 * Email OTP verification for signup, login, and password reset
 */

import { Router } from 'express';
import {
  sendSignupOTP,
  verifySignupOTP,
  sendLoginOTP,
  verifyLoginOTP,
  sendForgotPasswordOTP,
  verifyForgotPasswordOTP,
  resetPassword,
  resendOTP,
  checkOTPStatus,
} from '../controllers/otp.js';

const router = Router();

// ============================================
// SIGNUP WITH OTP
// ============================================

/**
 * @route   POST /api/otp/signup/send
 * @desc    Send OTP for new user registration
 * @body    { email, password, phone?, username? }
 * @access  Public
 */
router.post('/signup/send', sendSignupOTP);

/**
 * @route   POST /api/otp/signup/verify
 * @desc    Verify OTP and create account
 * @body    { email, otpCode }
 * @access  Public
 */
router.post('/signup/verify', verifySignupOTP);

// ============================================
// LOGIN WITH OTP
// ============================================

/**
 * @route   POST /api/otp/login/send
 * @desc    Send OTP for login (alternative to password)
 * @body    { email }
 * @access  Public
 */
router.post('/login/send', sendLoginOTP);

/**
 * @route   POST /api/otp/login/verify
 * @desc    Verify OTP and login
 * @body    { email, otpCode }
 * @access  Public
 */
router.post('/login/verify', verifyLoginOTP);

// ============================================
// FORGOT PASSWORD WITH OTP
// ============================================

/**
 * @route   POST /api/otp/forgot-password/send
 * @desc    Send OTP for password reset
 * @body    { email }
 * @access  Public
 */
router.post('/forgot-password/send', sendForgotPasswordOTP);

/**
 * @route   POST /api/otp/forgot-password/verify
 * @desc    Verify OTP for password reset
 * @body    { email, otpCode }
 * @access  Public
 */
router.post('/forgot-password/verify', verifyForgotPasswordOTP);

/**
 * @route   POST /api/otp/forgot-password/reset
 * @desc    Reset password after OTP verification
 * @body    { email, otpCode, newPassword }
 * @access  Public
 */
router.post('/forgot-password/reset', resetPassword);

// ============================================
// UTILITY ROUTES
// ============================================

/**
 * @route   POST /api/otp/resend
 * @desc    Resend OTP for any purpose
 * @body    { email, purpose: 'signup' | 'login' | 'forgot_password' }
 * @access  Public
 */
router.post('/resend', resendOTP);

/**
 * @route   GET /api/otp/status/:email/:purpose
 * @desc    Check OTP status for an email
 * @params  email, purpose: 'signup' | 'login' | 'forgot_password'
 * @access  Public
 */
router.get('/status/:email/:purpose', checkOTPStatus);

export default router;
