/**
 * Public Products Routes
 * No auth required — public-facing endpoints
 */

import { Router } from 'express';
import { listProducts, getProductById } from '../controllers/publicProducts.js';

const router = Router();

// GET /api/products — list products with search, filter, sort, pagination
router.get('/', listProducts);

// GET /api/products/:idOrSlug — single product details
router.get('/:idOrSlug', getProductById);

export default router;
