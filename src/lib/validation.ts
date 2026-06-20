/**
 * Form Validation Utilities
 * Client-side validation for better UX (instant feedback)
 * Backend also validates for security (double layer protection)
 */

// ============================================
// VALIDATION PATTERNS
// ============================================

// Email pattern
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Phone pattern (10 digits starting with 6-9 for India)
const PHONE_PATTERN = /^[6-9]\d{9}$/;

// Password pattern: min 8 chars, 1 uppercase, 1 lowercase, 1 number
const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/;

// Username pattern: alphanumeric only
const USERNAME_PATTERN = /^[a-zA-Z0-9]+$/;

// ============================================
// VALIDATION RESULT TYPE
// ============================================

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

// ============================================
// INDIVIDUAL FIELD VALIDATORS
// ============================================

/**
 * Validate email address
 */
export const validateEmail = (email: string): ValidationResult => {
  const trimmed = email?.trim() || '';
  
  if (!trimmed) {
    return { isValid: false, error: 'Email is required' };
  }
  
  if (!EMAIL_PATTERN.test(trimmed)) {
    return { isValid: false, error: 'Please enter a valid email address' };
  }
  
  return { isValid: true };
};

/**
 * Validate password
 */
export const validatePassword = (password: string): ValidationResult => {
  if (!password) {
    return { isValid: false, error: 'Password is required' };
  }
  
  if (password.length < 8) {
    return { isValid: false, error: 'Password must be at least 8 characters' };
  }
  
  if (!/[a-z]/.test(password)) {
    return { isValid: false, error: 'Password must contain at least one lowercase letter' };
  }
  
  if (!/[A-Z]/.test(password)) {
    return { isValid: false, error: 'Password must contain at least one uppercase letter' };
  }
  
  if (!/\d/.test(password)) {
    return { isValid: false, error: 'Password must contain at least one number' };
  }
  
  return { isValid: true };
};

/**
 * Validate confirm password
 */
export const validateConfirmPassword = (password: string, confirmPassword: string): ValidationResult => {
  if (!confirmPassword) {
    return { isValid: false, error: 'Please confirm your password' };
  }
  
  if (password !== confirmPassword) {
    return { isValid: false, error: 'Passwords do not match' };
  }
  
  return { isValid: true };
};

/**
 * Validate phone number (optional field)
 */
export const validatePhone = (phone: string, required = false): ValidationResult => {
  const trimmed = phone?.trim() || '';
  
  if (!trimmed) {
    if (required) {
      return { isValid: false, error: 'Phone number is required' };
    }
    return { isValid: true }; // Optional field, empty is valid
  }
  
  if (!PHONE_PATTERN.test(trimmed)) {
    return { isValid: false, error: 'Please enter a valid 10-digit phone number' };
  }
  
  return { isValid: true };
};

/**
 * Validate username
 */
export const validateUsername = (username: string, required = false): ValidationResult => {
  const trimmed = username?.trim() || '';
  
  if (!trimmed) {
    if (required) {
      return { isValid: false, error: 'Username is required' };
    }
    return { isValid: true };
  }
  
  if (trimmed.length < 3) {
    return { isValid: false, error: 'Username must be at least 3 characters' };
  }
  
  if (trimmed.length > 30) {
    return { isValid: false, error: 'Username cannot exceed 30 characters' };
  }
  
  if (!USERNAME_PATTERN.test(trimmed)) {
    return { isValid: false, error: 'Username can only contain letters and numbers' };
  }
  
  return { isValid: true };
};

// ============================================
// FORM VALIDATORS
// ============================================

export interface SignupFormData {
  email: string;
  password: string;
  username: string;
  confirmPassword?: string;
  phone?: string;
}

export interface SignupValidationErrors {
  email?: string;
  password?: string;
  confirmPassword?: string;
  phone?: string;
  username?: string;
}

/**
 * Validate entire signup form
 * Returns errors object (empty if all valid)
 */
export const validateSignupForm = (data: SignupFormData): SignupValidationErrors => {
  const errors: SignupValidationErrors = {};
  
  // Required fields
  const emailResult = validateEmail(data.email);
  if (!emailResult.isValid) errors.email = emailResult.error;
  
  const passwordResult = validatePassword(data.password);
  if (!passwordResult.isValid) errors.password = passwordResult.error;
  
  if (data.confirmPassword !== undefined) {
    const confirmResult = validateConfirmPassword(data.password, data.confirmPassword);
    if (!confirmResult.isValid) errors.confirmPassword = confirmResult.error;
  }
  
  // Optional fields
  if (data.phone) {
    const phoneResult = validatePhone(data.phone);
    if (!phoneResult.isValid) errors.phone = phoneResult.error;
  }
  
  if (data.username) {
    const usernameResult = validateUsername(data.username);
    if (!usernameResult.isValid) errors.username = usernameResult.error;
  }
  
  return errors;
};

/**
 * Check if signup form is valid
 */
export const isSignupFormValid = (data: SignupFormData): boolean => {
  const errors = validateSignupForm(data);
  return Object.keys(errors).length === 0;
};

export interface LoginFormData {
  email: string;
  password: string;
}

export interface LoginValidationErrors {
  email?: string;
  password?: string;
}

/**
 * Validate login form
 */
export const validateLoginForm = (data: LoginFormData): LoginValidationErrors => {
  const errors: LoginValidationErrors = {};
  
  const emailResult = validateEmail(data.email);
  if (!emailResult.isValid) errors.email = emailResult.error;
  
  if (!data.password) {
    errors.password = 'Password is required';
  }
  
  return errors;
};

/**
 * Check if login form is valid
 */
export const isLoginFormValid = (data: LoginFormData): boolean => {
  const errors = validateLoginForm(data);
  return Object.keys(errors).length === 0;
};

// ============================================
// PASSWORD STRENGTH INDICATOR
// ============================================

export type PasswordStrength = 'weak' | 'fair' | 'good' | 'strong';

export interface PasswordStrengthResult {
  strength: PasswordStrength;
  score: number; // 0-4
  feedback: string[];
}

/**
 * Calculate password strength for visual indicator
 */
export const getPasswordStrength = (password: string): PasswordStrengthResult => {
  const feedback: string[] = [];
  let score = 0;
  
  if (!password) {
    return { strength: 'weak', score: 0, feedback: ['Enter a password'] };
  }
  
  // Length check
  if (password.length >= 8) {
    score += 1;
  } else {
    feedback.push('At least 8 characters');
  }
  
  // Lowercase check
  if (/[a-z]/.test(password)) {
    score += 1;
  } else {
    feedback.push('Add lowercase letter');
  }
  
  // Uppercase check
  if (/[A-Z]/.test(password)) {
    score += 1;
  } else {
    feedback.push('Add uppercase letter');
  }
  
  // Number check
  if (/\d/.test(password)) {
    score += 1;
  } else {
    feedback.push('Add a number');
  }
  
  // Special character bonus (not required but adds strength)
  if (/[@$!%*?&]/.test(password) && password.length >= 10) {
    score = Math.min(score + 1, 4);
  }
  
  let strength: PasswordStrength;
  if (score <= 1) strength = 'weak';
  else if (score === 2) strength = 'fair';
  else if (score === 3) strength = 'good';
  else strength = 'strong';
  
  return { strength, score, feedback };
};

export default {
  validateEmail,
  validatePassword,
  validateConfirmPassword,
  validatePhone,
  validateUsername,
  validateSignupForm,
  isSignupFormValid,
  validateLoginForm,
  isLoginFormValid,
  getPasswordStrength,
};
