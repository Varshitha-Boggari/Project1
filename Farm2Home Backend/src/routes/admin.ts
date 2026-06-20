/**
 * Admin Routes
 * All routes require authentication + admin role
 */

import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import {
  getDashboard,
  getUsers,
  getUserById,
  updateUserRole,
  updateUserStatus,
  getFarmers,
  updateFarmerVerification,
  updateFarmerStatus,
  getFarmerDocuments,
  verifyDocument,
  acceptAllDocuments,
  rejectAllDocuments,
  getProducts,
  updateProductStatus,
  updateProductFeatured,
  deleteProduct,
  getOrders,
  getOrderById,
  updateOrderStatus,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/admin.js';

const router = Router();

// All admin routes require authentication + admin role
const adminAuth = [authenticate, authorize('admin')];

// ============================================
// DASHBOARD
// ============================================

/**
 * @route   GET /api/admin/dashboard
 * @desc    Get admin dashboard stats
 * @access  Private (admin only)
 */
router.get('/dashboard', ...adminAuth, getDashboard);

// ============================================
// USER MANAGEMENT
// ============================================

/**
 * @route   GET /api/admin/users
 * @desc    Get all users with pagination & filters
 * @access  Private (admin only)
 */
router.get('/users', ...adminAuth, getUsers);

/**
 * @route   GET /api/admin/users/:id
 * @desc    Get user by ID
 * @access  Private (admin only)
 */
router.get('/users/:id', ...adminAuth, getUserById);

/**
 * @route   PUT /api/admin/users/:id/role
 * @desc    Update user role
 * @access  Private (admin only)
 */
router.put('/users/:id/role', ...adminAuth, updateUserRole);

/**
 * @route   PUT /api/admin/users/:id/status
 * @desc    Activate/deactivate user
 * @access  Private (admin only)
 */
router.put('/users/:id/status', ...adminAuth, updateUserStatus);

// ============================================
// FARMER MANAGEMENT
// ============================================

/**
 * @route   GET /api/admin/farmers
 * @desc    Get all farmers with pagination & filters
 * @access  Private (admin only)
 */
router.get('/farmers', ...adminAuth, getFarmers);

/**
 * @route   PUT /api/admin/farmers/:id/verify
 * @desc    Verify/unverify farmer
 * @access  Private (admin only)
 */
router.put('/farmers/:id/verify', ...adminAuth, updateFarmerVerification);

/**
 * @route   PUT /api/admin/farmers/:id/status
 * @desc    Activate/deactivate farmer
 * @access  Private (admin only)
 */
router.put('/farmers/:id/status', ...adminAuth, updateFarmerStatus);

/**
 * @route   GET /api/admin/farmers/:id/documents
 * @desc    Get farmer's verification documents
 * @access  Private (admin only)
 */
router.get('/farmers/:id/documents', ...adminAuth, getFarmerDocuments);

/**
 * @route   PUT /api/admin/farmers/:id/documents/:docType/verify
 * @desc    Approve or reject a single document
 * @access  Private (admin only)
 */
router.put('/farmers/:id/documents/:docType/verify', ...adminAuth, verifyDocument);

/**
 * @route   PUT /api/admin/farmers/:id/documents/accept-all
 * @desc    Approve all documents at once
 * @access  Private (admin only)
 */
router.put('/farmers/:id/documents/accept-all', ...adminAuth, acceptAllDocuments);

/**
 * @route   PUT /api/admin/farmers/:id/documents/reject-all
 * @desc    Reject all documents at once
 * @access  Private (admin only)
 */
router.put('/farmers/:id/documents/reject-all', ...adminAuth, rejectAllDocuments);

// ============================================
// PRODUCT MANAGEMENT
// ============================================

/**
 * @route   GET /api/admin/products
 * @desc    Get all products with pagination & filters
 * @access  Private (admin only)
 */
router.get('/products', ...adminAuth, getProducts);

/**
 * @route   PUT /api/admin/products/:id/status
 * @desc    Update product status
 * @access  Private (admin only)
 */
router.put('/products/:id/status', ...adminAuth, updateProductStatus);

/**
 * @route   PUT /api/admin/products/:id/featured
 * @desc    Toggle product featured
 * @access  Private (admin only)
 */
router.put('/products/:id/featured', ...adminAuth, updateProductFeatured);

/**
 * @route   DELETE /api/admin/products/:id
 * @desc    Delete product (admin override)
 * @access  Private (admin only)
 */
router.delete('/products/:id', ...adminAuth, deleteProduct);

// ============================================
// ORDER MANAGEMENT
// ============================================

/**
 * @route   GET /api/admin/orders
 * @desc    Get all orders with pagination & filters
 * @access  Private (admin only)
 */
router.get('/orders', ...adminAuth, getOrders);

/**
 * @route   GET /api/admin/orders/:id
 * @desc    Get order by ID (full details)
 * @access  Private (admin only)
 */
router.get('/orders/:id', ...adminAuth, getOrderById);

/**
 * @route   PUT /api/admin/orders/:id/status
 * @desc    Update order status
 * @access  Private (admin only)
 */
router.put('/orders/:id/status', ...adminAuth, updateOrderStatus);

// ============================================
// CATEGORY MANAGEMENT
// ============================================

/**
 * @route   GET /api/admin/categories
 * @desc    Get all categories
 * @access  Private (admin only)
 */
router.get('/categories', ...adminAuth, getCategories);

/**
 * @route   POST /api/admin/categories
 * @desc    Create new category
 * @access  Private (admin only)
 */
router.post('/categories', ...adminAuth, createCategory);

/**
 * @route   PUT /api/admin/categories/:id
 * @desc    Update category
 * @access  Private (admin only)
 */
router.put('/categories/:id', ...adminAuth, updateCategory);

/**
 * @route   DELETE /api/admin/categories/:id
 * @desc    Delete category
 * @access  Private (admin only)
 */
router.delete('/categories/:id', ...adminAuth, deleteCategory);

export default router;
