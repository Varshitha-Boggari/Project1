/**
 * Public Farmers Routes
 * No auth required — these are public-facing endpoints
 */

import { Router } from 'express';
import { listFarmers, getFarmerById } from '../controllers/publicFarmers.js';

const router = Router();

// GET /api/farmers — list verified farmers with search, filter, pagination
router.get('/', listFarmers);

// GET /api/farmers/:id — single farmer profile + products
router.get('/:id', getFarmerById);

export default router;
