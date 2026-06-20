/**
 * Upload Routes
 * Routes for image upload operations
 */

import express from 'express';
import { uploadProfilePicture, removeProfilePicture, getProfilePicture, upload } from '../controllers/upload.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

/**
 * @route   POST /api/upload/profile-image
 * @desc    Upload profile image
 * @access  Private
 * @body    FormData with 'image' file, OR JSON { image: "base64_encoded_image" }
 */
router.post('/profile-image', authenticate, upload.single('image'), uploadProfilePicture);

/**
 * @route   GET /api/upload/profile-image
 * @desc    Get current profile image URL
 * @access  Private
 */
router.get('/profile-image', authenticate, getProfilePicture);

/**
 * @route   DELETE /api/upload/profile-image
 * @desc    Delete profile image
 * @access  Private
 */
router.delete('/profile-image', authenticate, removeProfilePicture);

export default router;
