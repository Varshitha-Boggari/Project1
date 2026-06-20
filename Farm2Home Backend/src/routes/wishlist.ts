/**
 * Wishlist Routes
 * Routes for user wishlist management (authenticated)
 */

import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  checkWishlist,
} from '../controllers/wishlist.js';

const router = Router();

/**
 * @route   GET /api/wishlist
 * @desc    Get user's wishlist
 * @access  Private
 */
router.get('/', authenticate, getWishlist);

/**
 * @route   POST /api/wishlist
 * @desc    Add product to wishlist
 * @access  Private
 */
router.post('/', authenticate, addToWishlist);

/**
 * @route   POST /api/wishlist/check
 * @desc    Bulk check which products are wishlisted
 * @access  Private
 */
router.post('/check', authenticate, checkWishlist);

/**
 * @route   DELETE /api/wishlist/:productId
 * @desc    Remove product from wishlist
 * @access  Private
 */
router.delete('/:productId', authenticate, removeFromWishlist);

export default router;
