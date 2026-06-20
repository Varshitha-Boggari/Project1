/**
 * Upload Controller
 * Handles image uploads for profile and products
 */

import { Response } from 'express';
import { AuthRequest } from '../types/auth.js';
import { supabase } from '../config/supabase.js';
import { uploadProfileImage, deleteProfileImage } from '../config/cloudinary.js';
import multer from 'multer';

// Configure multer for memory storage
const storage = multer.memoryStorage();
export const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept only images
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

/**
 * Upload Profile Image
 * POST /api/upload/profile-image
 * 
 * - Accepts: FormData with 'image' file field
 * - If user has NO profile image: uploads new image with UUID filename
 * - If user ALREADY HAS profile image: REPLACES old image with new one
 */
export const uploadProfilePicture = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    if (!req.file) {
      res.status(400).json({
        success: false,
        message: 'No image provided. Please upload an image file.',
      });
      return;
    }

    const hadPreviousImage = !!req.user.avatar_url;

    // Upload to Cloudinary with UUID-based naming
    const uploadResult = await uploadProfileImage(req.file.buffer, req.user.id);

    if (!uploadResult.success) {
      res.status(500).json({
        success: false,
        message: uploadResult.error || 'Failed to upload image',
      });
      return;
    }

    // Update profile with new avatar URL
    const { data: profile, error: updateError } = await supabase
      .from('profiles')
      .update({ avatar_url: uploadResult.url })
      .eq('id', req.user.id)
      .select('id, email, username, avatar_url')
      .single();

    if (updateError) {
      console.error('Profile update error:', updateError);
      res.status(500).json({
        success: false,
        message: 'Image uploaded but failed to update profile',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: hadPreviousImage 
        ? 'Profile image replaced successfully' 
        : 'Profile image uploaded successfully',
      avatar_url: uploadResult.url,
      replaced: hadPreviousImage,
      user: profile,
    });
  } catch (error: any) {
    console.error('Upload Profile Image Error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while uploading image',
    });
  }
};

/**
 * Delete Profile Image
 * DELETE /api/upload/profile-image
 * 
 * - Removes the profile image from Cloudinary (permanently deleted)
 * - Sets avatar_url to null in profiles table
 */
export const removeProfilePicture = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    // Check if user has a profile image
    if (!req.user.avatar_url) {
      res.status(400).json({
        success: false,
        message: 'No profile image to delete',
      });
      return;
    }

    // Delete from Cloudinary (permanently removes the image)
    const deleted = await deleteProfileImage(req.user.id);

    if (!deleted) {
      // Log warning but continue - image might already be deleted or doesn't exist
      console.warn(`⚠️ Could not delete Cloudinary image for user: ${req.user.id}`);
    }

    // Update profile to remove avatar URL
    const { data: profile, error: updateError } = await supabase
      .from('profiles')
      .update({ avatar_url: null })
      .eq('id', req.user.id)
      .select('id, email, username, avatar_url')
      .single();

    if (updateError) {
      console.error('Profile update error:', updateError);
      res.status(500).json({
        success: false,
        message: 'Failed to update profile',
      });
      return;
    }

    console.log(`✅ Profile image removed for user: ${req.user.id}`);

    res.status(200).json({
      success: true,
      message: 'Profile image removed successfully',
      cloudinary_deleted: deleted,
      user: profile,
    });
  } catch (error: any) {
    console.error('Remove Profile Image Error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while removing image',
    });
  }
};

/**
 * Get Profile Image URL
 * GET /api/upload/profile-image
 */
export const getProfilePicture = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    res.status(200).json({
      success: true,
      avatar_url: req.user.avatar_url || null,
      has_image: !!req.user.avatar_url,
    });
  } catch (error: any) {
    console.error('Get Profile Image Error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred',
    });
  }
};

export default {
  uploadProfilePicture,
  removeProfilePicture,
  getProfilePicture,
};
