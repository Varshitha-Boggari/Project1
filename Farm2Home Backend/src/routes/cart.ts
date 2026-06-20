/**
 * Cart Routes
 * Routes for shopping cart management (authenticated)
 */

import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
  syncCart,
} from '../controllers/cart.js';

const router = Router();

/**
 * @route   GET /api/cart
 * @desc    Get user's cart
 * @access  Private
 */
router.get('/', authenticate, getCart);

/**
 * @route   POST /api/cart
 * @desc    Add product to cart
 * @access  Private
 */
router.post('/', authenticate, addToCart);

/**
 * @route   POST /api/cart/sync
 * @desc    Sync local cart items to server
 * @access  Private
 */
router.post('/sync', authenticate, syncCart);

/**
 * @route   PUT /api/cart/:productId
 * @desc    Update cart item quantity
 * @access  Private
 */
router.put('/:productId', authenticate, updateCartItem);

/**
 * @route   DELETE /api/cart/:productId
 * @desc    Remove product from cart
 * @access  Private
 */
router.delete('/:productId', authenticate, removeFromCart);

/**
 * @route   DELETE /api/cart
 * @desc    Clear entire cart
 * @access  Private
 */
router.delete('/', authenticate, clearCart);

export default router;
