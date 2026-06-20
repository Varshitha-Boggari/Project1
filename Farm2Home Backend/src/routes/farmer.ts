/**
 * Farmer Routes
 * Routes for farmer onboarding, profile, product management, and dashboard
 */

import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import {
  onboardFarmer,
  getFarmerProfile,
  updateFarmerProfile,
  getDashboard,
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getOrders,
  updateOrderStatus,
  uploadDocument,
  removeDocument,
  getDocuments,
  updateLocation,
  submitDocuments,
  uploadProductImages,
  deleteProductImageHandler,
  setPrimaryImage,
  getCategories,
} from '../controllers/farmer.js';
import { upload } from '../controllers/upload.js';

const router = Router();

// ============================================
// ONBOARDING (Authenticated users only)
// ============================================

/**
 * @route   POST /api/farmer/onboard
 * @desc    Complete farmer onboarding (creates farmer record + upgrades role)
 * @access  Private (any authenticated user)
 */
router.post('/onboard', authenticate, onboardFarmer);

// ============================================
// FARMER PROFILE (Farmer role required)
// ============================================

/**
 * @route   GET /api/farmer/profile
 * @desc    Get farmer's own profile
 * @access  Private (farmer)
 */
router.get('/profile', authenticate, authorize('farmer', 'admin'), getFarmerProfile);

/**
 * @route   PUT /api/farmer/profile
 * @desc    Update farmer profile
 * @access  Private (farmer)
 */
router.put('/profile', authenticate, authorize('farmer', 'admin'), updateFarmerProfile);

// ============================================
// DASHBOARD (Farmer role required)
// ============================================

/**
 * @route   GET /api/farmer/dashboard
 * @desc    Get farmer dashboard with stats
 * @access  Private (farmer)
 */
router.get('/dashboard', authenticate, authorize('farmer', 'admin'), getDashboard);

// ============================================
// PRODUCTS (Farmer role required)
// ============================================

/**
 * @route   GET /api/farmer/products
 * @desc    Get all products for the farmer
 * @access  Private (farmer)
 */
router.get('/products', authenticate, authorize('farmer', 'admin'), getProducts);

/**
 * @route   GET /api/farmer/products/:id
 * @desc    Get a single product
 * @access  Private (farmer)
 */
router.get('/products/:id', authenticate, authorize('farmer', 'admin'), getProductById);

/**
 * @route   POST /api/farmer/products
 * @desc    Create a new product
 * @access  Private (farmer)
 */
router.post('/products', authenticate, authorize('farmer', 'admin'), createProduct);

/**
 * @route   PUT /api/farmer/products/:id
 * @desc    Update a product
 * @access  Private (farmer)
 */
router.put('/products/:id', authenticate, authorize('farmer', 'admin'), updateProduct);

/**
 * @route   DELETE /api/farmer/products/:id
 * @desc    Delete a product
 * @access  Private (farmer)
 */
router.delete('/products/:id', authenticate, authorize('farmer', 'admin'), deleteProduct);

/**
 * @route   POST /api/farmer/products/:id/images
 * @desc    Upload images for a product (base64 array)
 * @access  Private (farmer)
 */
router.post('/products/:id/images', authenticate, authorize('farmer', 'admin'), uploadProductImages);

/**
 * @route   DELETE /api/farmer/products/:id/images/:imageId
 * @desc    Delete a product image
 * @access  Private (farmer)
 */
router.delete('/products/:id/images/:imageId', authenticate, authorize('farmer', 'admin'), deleteProductImageHandler);

/**
 * @route   PATCH /api/farmer/products/:id/images/:imageId/primary
 * @desc    Set an image as the primary image for a product
 * @access  Private (farmer)
 */
router.patch('/products/:id/images/:imageId/primary', authenticate, authorize('farmer', 'admin'), setPrimaryImage);

// ============================================
// CATEGORIES (for product form)
// ============================================

/**
 * @route   GET /api/farmer/categories
 * @desc    Get active categories for product form
 * @access  Private (farmer)
 */
router.get('/categories', authenticate, authorize('farmer', 'admin'), getCategories);

// ============================================
// DOCUMENT VERIFICATION (Farmer role required)
// ============================================

/**
 * @route   GET /api/farmer/documents
 * @desc    Get farmer's verification documents & status
 * @access  Private (farmer)
 */
router.get('/documents', authenticate, authorize('farmer', 'admin'), getDocuments);

/**
 * @route   POST /api/farmer/documents/upload
 * @desc    Upload a verification document (Aadhar, PAN, or live photo)
 * @access  Private (farmer)
 */
router.post('/documents/upload', authenticate, authorize('farmer', 'admin'), upload.single('document'), uploadDocument);

/**
 * @route   DELETE /api/farmer/documents/:docType
 * @desc    Remove a verification document (Aadhar, PAN, or photo)
 * @access  Private (farmer)
 */
router.delete('/documents/:docType', authenticate, authorize('farmer', 'admin'), removeDocument);

/**
 * @route   PUT /api/farmer/documents/location
 * @desc    Update farmer location coordinates
 * @access  Private (farmer)
 */
router.put('/documents/location', authenticate, authorize('farmer', 'admin'), updateLocation);

/**
 * @route   POST /api/farmer/documents/submit
 * @desc    Submit all documents for admin verification
 * @access  Private (farmer)
 */
router.post('/documents/submit', authenticate, authorize('farmer', 'admin'), submitDocuments);

// ============================================
// ORDERS (Farmer role required)
// ============================================

/**
 * @route   GET /api/farmer/orders
 * @desc    Get farmer's orders
 * @access  Private (farmer)
 */
router.get('/orders', authenticate, authorize('farmer', 'admin'), getOrders);

/**
 * @route   PUT /api/farmer/orders/:id/status
 * @desc    Update order status
 * @access  Private (farmer)
 */
router.put('/orders/:id/status', authenticate, authorize('farmer', 'admin'), updateOrderStatus);

export default router;
