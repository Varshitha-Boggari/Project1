/**
 * Authentication Routes
 * Routes for user authentication and profile management
 */

import express from 'express';
import { 
  signup, 
  login, 
  getCurrentUser, 
  updateProfile, 
  logout,
  changePassword,
  forgotPassword,
  checkEmail,
  checkPhone,
} from '../controllers/auth.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// ============================================
// PUBLIC ROUTES (No authentication required)
// ============================================

/**
 * @route   POST /api/auth/signup
 * @desc    Register a new user
 * @access  Public
 */
router.post('/signup', signup);

/**
 * @route   POST /api/auth/login
 * @desc    Login user
 * @access  Public
 */
router.post('/login', login);

/**
 * @route   POST /api/auth/forgot-password
 * @desc    Request password reset email
 * @access  Public
 */
router.post('/forgot-password', forgotPassword);

/**
 * @route   POST /api/auth/check-email
 * @desc    Check if email already exists
 * @access  Public
 */
router.post('/check-email', checkEmail);

/**
 * @route   POST /api/auth/check-phone
 * @desc    Check if phone number already exists
 * @access  Public
 */
router.post('/check-phone', checkPhone);

// ============================================
// PROTECTED ROUTES (Authentication required)
// ============================================

/**
 * @route   GET /api/auth/me
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/me', authenticate, getCurrentUser);

/**
 * @route   PUT /api/auth/profile
 * @desc    Update user profile
 * @access  Private
 */
router.put('/profile', authenticate, updateProfile);

/**
 * @route   POST /api/auth/change-password
 * @desc    Change user password
 * @access  Private
 */
router.post('/change-password', authenticate, changePassword);

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user
 * @access  Private
 */
router.post('/logout', authenticate, logout);

export default router;
