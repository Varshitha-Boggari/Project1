/**
 * Cloudinary Configuration
 * Handles image upload to Cloudinary with UUID-based naming
 */

import { v2 as cloudinary, UploadApiResponse, UploadApiErrorResponse } from 'cloudinary';
import 'dotenv/config';

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

// Validate configuration
if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
  console.warn('⚠️ Cloudinary configuration missing. Image uploads will not work.');
} else {
  console.log('✅ Cloudinary configured successfully');
}

/**
 * Upload result interface
 */
export interface UploadResult {
  success: boolean;
  url?: string;
  publicId?: string;
  error?: string;
}

/**
 * Upload profile image to Cloudinary
 * Stores in farm2home/profile_images/ with UUID-based naming
 * If an image already exists for this user, it will be REPLACED (same URL, new image)
 * 
 * @param imageBuffer - Image file buffer from multer
 * @param userId - User's UUID from Supabase
 * @returns Upload result with URL
 */
export const uploadProfileImage = async (
  imageBuffer: Buffer,
  userId: string
): Promise<UploadResult> => {
  try {
    // Convert Buffer to base64 data URL for Cloudinary
    const uploadData = `data:image/jpeg;base64,${imageBuffer.toString('base64')}`;

    const result: UploadApiResponse = await cloudinary.uploader.upload(uploadData, {
      public_id: userId,
      folder: 'farm2home/profile_images',
      overwrite: true,           // Replace existing image with same public_id
      invalidate: true,          // Invalidate CDN cache so new image shows immediately
      resource_type: 'image',
      transformation: [
        { width: 500, height: 500, crop: 'fill', gravity: 'face' },
        { quality: 'auto', fetch_format: 'auto' },
      ],
    });

    console.log(`✅ Profile image uploaded/replaced for user: ${userId}`);

    return {
      success: true,
      url: result.secure_url,
      publicId: result.public_id,
    };
  } catch (error: any) {
    console.error('Cloudinary upload error:', error);
    return {
      success: false,
      error: error.message || 'Failed to upload image',
    };
  }
};

/**
 * Upload product image to Cloudinary
 * Stores in farm2home/products/{farmerId}/ with product-based naming
 * 
 * @param imageData - Base64 encoded image or file path
 * @param farmerId - Farmer's UUID
 * @param productId - Product UUID
 * @param position - Image position (0, 1, 2, etc.)
 * @returns Upload result with URL
 */
export const uploadProductImage = async (
  imageData: string,
  farmerId: string,
  productId: string,
  position: number = 0
): Promise<UploadResult> => {
  try {
    const result: UploadApiResponse = await cloudinary.uploader.upload(imageData, {
      public_id: `${productId}_${position}`,
      folder: `farm2home/products/${farmerId}/${productId}`,
      overwrite: true,
      resource_type: 'image',
      transformation: [
        { width: 800, height: 800, crop: 'limit' },
        { quality: 'auto', fetch_format: 'auto' },
      ],
    });

    return {
      success: true,
      url: result.secure_url,
      publicId: result.public_id,
    };
  } catch (error: any) {
    console.error('Cloudinary upload error:', error);
    return {
      success: false,
      error: error.message || 'Failed to upload image',
    };
  }
};

/**
 * Upload farmer verification document to Cloudinary
 * Stores in farm2home/farmerdoc/{farmerId}/ with document type naming
 * 
 * @param imageBuffer - Image file buffer from multer or base64 data URL
 * @param farmerId - Farmer's UUID from farmers table
 * @param docType - Document type: 'aadhar', 'pan', or 'photo'
 * @returns Upload result with URL
 */
export const uploadFarmerDocument = async (
  imageData: Buffer | string,
  farmerId: string,
  docType: 'aadhar' | 'pan' | 'photo'
): Promise<UploadResult> => {
  try {
    // Convert Buffer to base64 data URL if needed
    const uploadData = Buffer.isBuffer(imageData)
      ? `data:image/jpeg;base64,${imageData.toString('base64')}`
      : imageData;

    const transformations = docType === 'photo'
      ? [
          { width: 600, height: 600, crop: 'fill' as const, gravity: 'face' as const },
          { quality: 'auto' as const, fetch_format: 'auto' as const },
        ]
      : [
          { width: 1200, height: 800, crop: 'limit' as const },
          { quality: 'auto' as const, fetch_format: 'auto' as const },
        ];

    const result: UploadApiResponse = await cloudinary.uploader.upload(uploadData, {
      public_id: docType,
      folder: `farm2home/farmerdoc/${farmerId}`,
      overwrite: true,
      invalidate: true,
      resource_type: 'image',
      transformation: transformations,
    });

    console.log(`✅ Farmer document uploaded: ${docType} for farmer: ${farmerId}`);

    return {
      success: true,
      url: result.secure_url,
      publicId: result.public_id,
    };
  } catch (error: any) {
    console.error('Cloudinary farmer doc upload error:', error);
    return {
      success: false,
      error: error.message || 'Failed to upload document',
    };
  }
};

/**
 * Delete product image from Cloudinary
 * 
 * @param farmerId - Farmer's UUID
 * @param productId - Product UUID
 * @param position - Image position
 * @returns Success status
 */
export const deleteProductImage = async (farmerId: string, productId: string, position: number): Promise<boolean> => {
  return deleteImage(`farm2home/products/${farmerId}/${productId}/${productId}_${position}`);
};

/**
 * Delete farmer verification document from Cloudinary
 * 
 * @param farmerId - Farmer's UUID from farmers table
 * @param docType - Document type
 * @returns Success status
 */
export const deleteFarmerDocument = async (farmerId: string, docType: string): Promise<boolean> => {
  return deleteImage(`farm2home/farmerdoc/${farmerId}/${docType}`);
};

/**
 * Delete image from Cloudinary
 * 
 * @param publicId - The public ID of the image to delete
 * @returns Success status
 */
export const deleteImage = async (publicId: string): Promise<boolean> => {
  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      invalidate: true,  // Invalidate CDN cache so deleted image doesn't show
    });
    
    if (result.result === 'ok' || result.result === 'not found') {
      console.log(`✅ Image deleted from Cloudinary: ${publicId}`);
      return true;
    }
    
    console.warn(`⚠️ Cloudinary delete returned: ${result.result}`);
    return false;
  } catch (error: any) {
    console.error('Cloudinary delete error:', error);
    return false;
  }
};

/**
 * Delete profile image
 * 
 * @param userId - User's UUID
 * @returns Success status
 */
export const deleteProfileImage = async (userId: string): Promise<boolean> => {
  return deleteImage(`farm2home/profile_images/${userId}`);
};

export { cloudinary };
export default {
  uploadProfileImage,
  uploadProductImage,
  uploadFarmerDocument,
  deleteImage,
  deleteProfileImage,
  deleteProductImage,
  deleteFarmerDocument,
};
