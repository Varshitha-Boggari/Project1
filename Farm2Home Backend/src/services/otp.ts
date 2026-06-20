/**
 * OTP Service
 * Handles OTP generation, storage, verification, and cleanup
 */

import { supabase } from '../config/supabase.js';
import { sendOTPEmail } from '../config/email.js';

// OTP Configuration
const OTP_LENGTH = parseInt(process.env.OTP_LENGTH || '6');
const OTP_EXPIRY_MINUTES = parseInt(process.env.OTP_EXPIRY_MINUTES || '5');
const MAX_ATTEMPTS = 5;

// OTP Purpose types
export type OTPPurpose = 'signup' | 'login' | 'forgot_password';

// OTP Record interface
export interface OTPRecord {
  id: string;
  email: string;
  otp_code: string;
  purpose: OTPPurpose;
  is_verified: boolean;
  attempts: number;
  max_attempts: number;
  expires_at: string;
  verified_at: string | null;
  user_data: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

// Response interface
export interface OTPResponse {
  success: boolean;
  message: string;
  expiresIn?: number;
  data?: Record<string, unknown>;
}

/**
 * Generate random numeric OTP
 */
export const generateOTP = (): string => {
  const digits = '0123456789';
  let otp = '';
  for (let i = 0; i < OTP_LENGTH; i++) {
    otp += digits[Math.floor(Math.random() * digits.length)];
  }
  return otp;
};

/**
 * Cleanup expired OTPs from database
 */
export const cleanupExpiredOTPs = async (): Promise<void> => {
  try {
    // Delete expired unverified OTPs
    await supabase
      .from('otp_verifications')
      .delete()
      .lt('expires_at', new Date().toISOString())
      .eq('is_verified', false);

    // Delete verified OTPs older than 24 hours
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    await supabase
      .from('otp_verifications')
      .delete()
      .eq('is_verified', true)
      .lt('verified_at', oneDayAgo);
  } catch (error) {
    console.error('❌ Error cleaning up expired OTPs:', error);
  }
};

/**
 * Send OTP for a specific purpose
 * @param email - User's email address
 * @param purpose - Purpose of OTP (signup, login, forgot_password)
 * @param userData - Optional user data to store with OTP (for signup)
 */
export const sendOTP = async (
  email: string,
  purpose: OTPPurpose,
  userData?: Record<string, unknown>
): Promise<OTPResponse> => {
  try {
    const normalizedEmail = email.toLowerCase().trim();

    // Cleanup expired OTPs first
    await cleanupExpiredOTPs();

    // Generate new OTP
    const otpCode = generateOTP();
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000).toISOString();

    // Check if there's an existing OTP for this email and purpose
    const { data: existingRecord } = await supabase
      .from('otp_verifications')
      .select('id')
      .eq('email', normalizedEmail)
      .eq('purpose', purpose)
      .eq('is_verified', false)
      .limit(1);

    let dbError;

    if (existingRecord && existingRecord.length > 0) {
      // Update existing record with new OTP
      const { error } = await supabase
        .from('otp_verifications')
        .update({
          otp_code: otpCode,
          expires_at: expiresAt,
          attempts: 0,
          is_verified: false,
          verified_at: null,
          user_data: userData || null,
          created_at: new Date().toISOString(),
        })
        .eq('id', existingRecord[0].id);
      dbError = error;
      console.log(`📝 Updated existing OTP for ${normalizedEmail} (${purpose})`);
    } else {
      // Insert new record
      const { error } = await supabase
        .from('otp_verifications')
        .insert({
          email: normalizedEmail,
          otp_code: otpCode,
          purpose,
          expires_at: expiresAt,
          user_data: userData || null,
        });
      dbError = error;
      console.log(`📝 Created new OTP for ${normalizedEmail} (${purpose})`);
    }

    if (dbError) {
      console.error('❌ Database error:', dbError);
      return {
        success: false,
        message: 'Failed to generate OTP. Please try again.',
      };
    }

    // Send OTP via email
    const emailSent = await sendOTPEmail(normalizedEmail, otpCode, purpose);

    if (!emailSent) {
      // Rollback - delete the OTP record if email fails
      await supabase
        .from('otp_verifications')
        .delete()
        .eq('email', normalizedEmail)
        .eq('otp_code', otpCode)
        .eq('purpose', purpose);

      return {
        success: false,
        message: 'Failed to send OTP email. Please check your email address.',
      };
    }

    return {
      success: true,
      message: `OTP sent successfully to ${normalizedEmail}`,
      expiresIn: OTP_EXPIRY_MINUTES,
    };
  } catch (error) {
    console.error('❌ Error sending OTP:', error);
    return {
      success: false,
      message: 'An error occurred while sending OTP. Please try again.',
    };
  }
};

/**
 * Verify OTP code
 * @param email - User's email address
 * @param otpCode - OTP code to verify
 * @param purpose - Purpose of OTP
 */
export const verifyOTP = async (
  email: string,
  otpCode: string,
  purpose: OTPPurpose
): Promise<OTPResponse> => {
  try {
    const normalizedEmail = email.toLowerCase().trim();

    // Find the OTP record
    const { data: records, error: selectError } = await supabase
      .from('otp_verifications')
      .select('*')
      .eq('email', normalizedEmail)
      .eq('purpose', purpose)
      .eq('is_verified', false)
      .order('created_at', { ascending: false })
      .limit(1);

    if (selectError) {
      console.error('❌ Database error:', selectError);
      return {
        success: false,
        message: 'An error occurred. Please try again.',
      };
    }

    if (!records || records.length === 0) {
      return {
        success: false,
        message: 'No pending OTP found. Please request a new one.',
      };
    }

    const otpRecord = records[0] as OTPRecord;

    // Check if OTP has expired
    if (new Date(otpRecord.expires_at) < new Date()) {
      return {
        success: false,
        message: 'OTP has expired. Please request a new one.',
      };
    }

    // Check max attempts
    if (otpRecord.attempts >= MAX_ATTEMPTS) {
      return {
        success: false,
        message: 'Too many failed attempts. Please request a new OTP.',
      };
    }

    // Verify OTP code
    if (otpRecord.otp_code !== otpCode) {
      // Increment attempts
      await supabase
        .from('otp_verifications')
        .update({ attempts: otpRecord.attempts + 1 })
        .eq('id', otpRecord.id);

      const remainingAttempts = MAX_ATTEMPTS - otpRecord.attempts - 1;
      return {
        success: false,
        message: `Invalid OTP code. ${remainingAttempts} attempt(s) remaining.`,
      };
    }

    // Mark OTP as verified
    const { error: updateError } = await supabase
      .from('otp_verifications')
      .update({
        is_verified: true,
        verified_at: new Date().toISOString(),
      })
      .eq('id', otpRecord.id);

    if (updateError) {
      console.error('❌ Error updating OTP status:', updateError);
      return {
        success: false,
        message: 'An error occurred. Please try again.',
      };
    }

    console.log(`✅ OTP verified successfully for ${normalizedEmail} (${purpose})`);

    return {
      success: true,
      message: 'OTP verified successfully!',
      data: otpRecord.user_data || undefined,
    };
  } catch (error) {
    console.error('❌ Error verifying OTP:', error);
    return {
      success: false,
      message: 'An error occurred while verifying OTP. Please try again.',
    };
  }
};

/**
 * Check OTP status for an email
 */
export const getOTPStatus = async (
  email: string,
  purpose: OTPPurpose
): Promise<{
  hasPendingOTP: boolean;
  isVerified: boolean;
  expiresAt?: string;
  createdAt?: string;
}> => {
  try {
    const normalizedEmail = email.toLowerCase().trim();

    const { data: records, error } = await supabase
      .from('otp_verifications')
      .select('*')
      .eq('email', normalizedEmail)
      .eq('purpose', purpose)
      .order('created_at', { ascending: false })
      .limit(1);

    if (error || !records || records.length === 0) {
      return {
        hasPendingOTP: false,
        isVerified: false,
      };
    }

    const latestOTP = records[0] as OTPRecord;
    const isExpired = new Date(latestOTP.expires_at) < new Date();

    return {
      hasPendingOTP: !latestOTP.is_verified && !isExpired,
      isVerified: latestOTP.is_verified,
      expiresAt: latestOTP.expires_at,
      createdAt: latestOTP.created_at,
    };
  } catch (error) {
    console.error('❌ Error getting OTP status:', error);
    return {
      hasPendingOTP: false,
      isVerified: false,
    };
  }
};

/**
 * Get verified OTP data (for signup flow)
 */
export const getVerifiedOTPData = async (
  email: string,
  purpose: OTPPurpose
): Promise<Record<string, unknown> | null> => {
  try {
    const normalizedEmail = email.toLowerCase().trim();

    const { data: records, error } = await supabase
      .from('otp_verifications')
      .select('user_data, verified_at')
      .eq('email', normalizedEmail)
      .eq('purpose', purpose)
      .eq('is_verified', true)
      .order('verified_at', { ascending: false })
      .limit(1);

    if (error || !records || records.length === 0) {
      return null;
    }

    // Check if verification is recent (within 15 minutes)
    const verifiedAt = new Date(records[0].verified_at);
    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);

    if (verifiedAt < fifteenMinutesAgo) {
      return null; // Verification too old
    }

    return records[0].user_data;
  } catch (error) {
    console.error('❌ Error getting verified OTP data:', error);
    return null;
  }
};

/**
 * Delete OTP record after successful use
 */
export const deleteOTPRecord = async (
  email: string,
  purpose: OTPPurpose
): Promise<void> => {
  try {
    const normalizedEmail = email.toLowerCase().trim();

    await supabase
      .from('otp_verifications')
      .delete()
      .eq('email', normalizedEmail)
      .eq('purpose', purpose);
  } catch (error) {
    console.error('❌ Error deleting OTP record:', error);
  }
};

export default {
  generateOTP,
  cleanupExpiredOTPs,
  sendOTP,
  verifyOTP,
  getOTPStatus,
  getVerifiedOTPData,
  deleteOTPRecord,
};
