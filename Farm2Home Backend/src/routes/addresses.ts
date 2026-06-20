/**
 * Addresses Routes
 * API endpoints for managing user delivery addresses
 */

import express from 'express';
import {
  getAddresses,
  getAddressById,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
} from '../controllers/addresses.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/addresses
 * @desc    Get all addresses for the authenticated user
 * @access  Private
 */
router.get('/', getAddresses);

/**
 * @route   GET /api/addresses/:id
 * @desc    Get a single address by ID
 * @access  Private
 */
router.get('/:id', getAddressById);

/**
 * @route   POST /api/addresses
 * @desc    Create a new address
 * @access  Private
 */
router.post('/', createAddress);

/**
 * @route   PUT /api/addresses/:id
 * @desc    Update an address
 * @access  Private
 */
router.put('/:id', updateAddress);

/**
 * @route   PUT /api/addresses/:id/default
 * @desc    Set an address as default
 * @access  Private
 */
router.put('/:id/default', setDefaultAddress);

/**
 * @route   DELETE /api/addresses/:id
 * @desc    Delete an address
 * @access  Private
 */
router.delete('/:id', deleteAddress);

export default router;
