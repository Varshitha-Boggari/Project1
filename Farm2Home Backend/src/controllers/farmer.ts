/**
 * Farmer Controller
 * Handles farmer onboarding, profile management, product CRUD, and dashboard
 */

import { Response } from 'express';
import { supabase } from '../config/supabase.js';
import { AuthRequest } from '../types/auth.js';
import { uploadFarmerDocument, deleteFarmerDocument, uploadProductImage, deleteProductImage } from '../config/cloudinary.js';
import Joi from 'joi';
import { validate } from '../utils/validation.js';

// ============================================
// VALIDATION SCHEMAS
// ============================================

const farmerOnboardingSchema = Joi.object({
  farm_name: Joi.string().min(2).max(255).required().messages({
    'string.min': 'Farm name must be at least 2 characters',
    'string.max': 'Farm name cannot exceed 255 characters',
    'any.required': 'Farm name is required',
  }),
  farm_description: Joi.string().max(2000).optional().allow(''),
  farm_size: Joi.string().max(50).optional().allow(''),
  farm_address: Joi.string().max(500).optional().allow(''),
  city: Joi.string().max(100).required().messages({
    'any.required': 'City is required',
  }),
  state: Joi.string().max(100).required().messages({
    'any.required': 'State is required',
  }),
  pincode: Joi.string().pattern(/^\d{6}$/).required().messages({
    'string.pattern.base': 'Please enter a valid 6-digit pincode',
    'any.required': 'Pincode is required',
  }),
  latitude: Joi.number().min(-90).max(90).optional(),
  longitude: Joi.number().min(-180).max(180).optional(),
  specializations: Joi.array().items(Joi.string()).optional(),
  certifications: Joi.array().items(Joi.string()).optional(),
  years_of_experience: Joi.number().integer().min(0).max(100).optional(),
  is_organic: Joi.boolean().optional(),
  upi_id: Joi.string().max(100).optional().allow(''),
});

const updateFarmerProfileSchema = Joi.object({
  farm_name: Joi.string().min(2).max(255).optional(),
  farm_description: Joi.string().max(2000).optional().allow(''),
  farm_size: Joi.string().max(50).optional().allow(''),
  farm_address: Joi.string().max(500).optional().allow(''),
  city: Joi.string().max(100).optional(),
  state: Joi.string().max(100).optional(),
  pincode: Joi.string().pattern(/^\d{6}$/).optional(),
  latitude: Joi.number().min(-90).max(90).optional(),
  longitude: Joi.number().min(-180).max(180).optional(),
  specializations: Joi.array().items(Joi.string()).optional(),
  certifications: Joi.array().items(Joi.string()).optional(),
  years_of_experience: Joi.number().integer().min(0).max(100).optional(),
  is_organic: Joi.boolean().optional(),
  upi_id: Joi.string().max(100).optional().allow(''),
});

const productSchema = Joi.object({
  category_id: Joi.string().uuid().optional().allow(null),
  name: Joi.string().min(2).max(255).required().messages({
    'any.required': 'Product name is required',
  }),
  description: Joi.string().max(2000).optional().allow(''),
  price: Joi.number().positive().required().messages({
    'any.required': 'Price is required',
    'number.positive': 'Price must be a positive number',
  }),
  compare_at_price: Joi.number().positive().optional().allow(null),
  unit: Joi.string().max(20).optional().default('kg'),
  min_order_quantity: Joi.number().positive().optional().default(1),
  max_order_quantity: Joi.number().positive().optional().allow(null),
  stock_quantity: Joi.number().min(0).optional().default(0),
  is_organic: Joi.boolean().optional().default(false),
  harvest_date: Joi.date().optional().allow(null),
  nutritional_info: Joi.string().max(500).optional().allow('', null),
  tags: Joi.array().items(Joi.string()).optional(),
  status: Joi.string().valid('active', 'inactive', 'out_of_stock').optional().default('active'),
});

const updateProductSchema = Joi.object({
  category_id: Joi.string().uuid().optional().allow(null),
  name: Joi.string().min(2).max(255).optional(),
  description: Joi.string().max(2000).optional().allow(''),
  price: Joi.number().positive().optional(),
  compare_at_price: Joi.number().positive().optional().allow(null),
  unit: Joi.string().max(20).optional(),
  min_order_quantity: Joi.number().positive().optional(),
  max_order_quantity: Joi.number().positive().optional().allow(null),
  stock_quantity: Joi.number().min(0).optional(),
  is_organic: Joi.boolean().optional(),
  harvest_date: Joi.date().optional().allow(null),
  nutritional_info: Joi.string().max(500).optional().allow('', null),
  tags: Joi.array().items(Joi.string()).optional(),
  status: Joi.string().valid('active', 'inactive', 'out_of_stock').optional(),
});

// ============================================
// HELPER
// ============================================

/**
 * Generate URL-safe slug from name
 */
const generateSlug = (name: string): string => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
};

/**
 * Get farmer record for the authenticated user
 */
const getFarmerForUser = async (userId: string) => {
  const { data, error } = await supabase
    .from('farmers')
    .select('*')
    .eq('user_id', userId)
    .single();
  return { farmer: data, error };
};

// ============================================
// ONBOARDING
// ============================================

/**
 * Complete Farmer Onboarding
 * POST /api/farmer/onboard
 *
 * Creates a farmer record for an authenticated user and upgrades their role.
 * User must already be registered (via customer signup or farmer signup with OTP).
 */
export const onboardFarmer = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    // Check if already a farmer
    const { farmer: existingFarmer } = await getFarmerForUser(req.user.id);
    if (existingFarmer) {
      res.status(409).json({
        success: false,
        message: 'You are already registered as a farmer.',
      });
      return;
    }

    // Validate request body
    const { error, value } = validate(farmerOnboardingSchema, req.body);
    if (error) {
      res.status(400).json({ success: false, message: error, field: 'validation' });
      return;
    }

    // Create farmer record
    const { data: farmer, error: insertError } = await supabase
      .from('farmers')
      .insert({
        user_id: req.user.id,
        farm_name: value.farm_name.trim(),
        farm_description: value.farm_description?.trim() || null,
        farm_size: value.farm_size?.trim() || null,
        farm_address: value.farm_address?.trim() || null,
        city: value.city.trim(),
        state: value.state.trim(),
        pincode: value.pincode.trim(),
        latitude: value.latitude || null,
        longitude: value.longitude || null,
        specializations: value.specializations || [],
        certifications: value.certifications || [],
        years_of_experience: value.years_of_experience || null,
        is_organic: value.is_organic || false,
        upi_id: value.upi_id?.trim() || null,
        is_verified: false,
        is_active: true,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Farmer creation error:', insertError);
      res.status(500).json({
        success: false,
        message: 'Failed to create farmer profile. Please try again.',
      });
      return;
    }

    // Update user role to 'farmer'
    const { error: roleError } = await supabase
      .from('profiles')
      .update({ role: 'farmer' })
      .eq('id', req.user.id);

    if (roleError) {
      console.error('Role update error:', roleError);
      // Rollback farmer record
      await supabase.from('farmers').delete().eq('id', farmer.id);
      res.status(500).json({
        success: false,
        message: 'Failed to update role. Please try again.',
      });
      return;
    }

    console.log(`✅ Farmer onboarded: ${req.user.email} - ${value.farm_name}`);

    res.status(201).json({
      success: true,
      message: 'Welcome to Farm2Home! Your farmer profile has been created.',
      farmer,
      user: {
        ...req.user,
        role: 'farmer',
      },
    });
  } catch (error: any) {
    console.error('Farmer Onboarding Error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred during onboarding.',
    });
  }
};

// ============================================
// FARMER PROFILE
// ============================================

/**
 * Get Farmer Profile (own)
 * GET /api/farmer/profile
 */
export const getFarmerProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { farmer, error } = await getFarmerForUser(req.user.id);
    if (error || !farmer) {
      res.status(404).json({
        success: false,
        message: 'Farmer profile not found. Please complete onboarding.',
      });
      return;
    }

    res.status(200).json({ success: true, farmer });
  } catch (error: any) {
    console.error('Get Farmer Profile Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch farmer profile' });
  }
};

/**
 * Update Farmer Profile
 * PUT /api/farmer/profile
 */
export const updateFarmerProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { farmer: existingFarmer } = await getFarmerForUser(req.user.id);
    if (!existingFarmer) {
      res.status(404).json({ success: false, message: 'Farmer profile not found' });
      return;
    }

    const { error: valError, value } = validate(updateFarmerProfileSchema, req.body);
    if (valError) {
      res.status(400).json({ success: false, message: valError, field: 'validation' });
      return;
    }

    // Build update data
    const updateData: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      if (val !== undefined) {
        updateData[key] = typeof val === 'string' ? val.trim() : val;
      }
    }

    const { data: farmer, error: updateError } = await supabase
      .from('farmers')
      .update(updateData)
      .eq('id', existingFarmer.id)
      .select()
      .single();

    if (updateError) {
      console.error('Farmer update error:', updateError);
      res.status(500).json({ success: false, message: 'Failed to update farmer profile' });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Farmer profile updated successfully',
      farmer,
    });
  } catch (error: any) {
    console.error('Update Farmer Profile Error:', error);
    res.status(500).json({ success: false, message: 'An error occurred' });
  }
};

// ============================================
// DASHBOARD
// ============================================

/**
 * Get Farmer Dashboard Stats
 * GET /api/farmer/dashboard
 */
export const getDashboard = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { farmer } = await getFarmerForUser(req.user.id);
    if (!farmer) {
      res.status(404).json({ success: false, message: 'Farmer profile not found' });
      return;
    }

    // Get product counts
    const { count: totalProducts } = await supabase
      .from('products')
      .select('*', { count: 'exact', head: true })
      .eq('farmer_id', farmer.id);

    const { count: activeProducts } = await supabase
      .from('products')
      .select('*', { count: 'exact', head: true })
      .eq('farmer_id', farmer.id)
      .eq('status', 'active');

    const { count: outOfStockProducts } = await supabase
      .from('products')
      .select('*', { count: 'exact', head: true })
      .eq('farmer_id', farmer.id)
      .eq('status', 'out_of_stock');

    // Get order counts
    const { count: totalOrders } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true })
      .eq('farmer_id', farmer.id);

    const { count: pendingOrders } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true })
      .eq('farmer_id', farmer.id)
      .in('status', ['pending', 'confirmed', 'processing']);

    const { count: completedOrders } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true })
      .eq('farmer_id', farmer.id)
      .eq('status', 'delivered');

    // Get recent orders (last 5)
    const { data: recentOrders } = await supabase
      .from('orders')
      .select('id, order_number, status, total_amount, created_at')
      .eq('farmer_id', farmer.id)
      .order('created_at', { ascending: false })
      .limit(5);

    // Get total revenue
    const { data: revenueData } = await supabase
      .from('orders')
      .select('total_amount')
      .eq('farmer_id', farmer.id)
      .eq('status', 'delivered');

    const totalRevenue = revenueData?.reduce((sum, o) => sum + (parseFloat(o.total_amount) || 0), 0) || 0;

    res.status(200).json({
      success: true,
      dashboard: {
        farmer,
        stats: {
          totalProducts: totalProducts || 0,
          activeProducts: activeProducts || 0,
          outOfStockProducts: outOfStockProducts || 0,
          totalOrders: totalOrders || 0,
          pendingOrders: pendingOrders || 0,
          completedOrders: completedOrders || 0,
          totalRevenue,
          avgRating: farmer.avg_rating || 0,
          totalReviews: farmer.total_reviews || 0,
        },
        recentOrders: recentOrders || [],
      },
    });
  } catch (error: any) {
    console.error('Dashboard Error:', error);
    res.status(500).json({ success: false, message: 'Failed to load dashboard' });
  }
};

// ============================================
// PRODUCTS CRUD
// ============================================

/**
 * Get all products for the farmer
 * GET /api/farmer/products
 */
export const getProducts = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { farmer } = await getFarmerForUser(req.user.id);
    if (!farmer) {
      res.status(404).json({ success: false, message: 'Farmer profile not found' });
      return;
    }

    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
    const offset = (page - 1) * limit;
    const status = req.query.status as string;

    let query = supabase
      .from('products')
      .select('*, product_images(id, image_url, is_primary, position)', { count: 'exact' })
      .eq('farmer_id', farmer.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (status && ['active', 'inactive', 'out_of_stock'].includes(status)) {
      query = query.eq('status', status);
    }

    const { data: products, count, error } = await query;

    if (error) {
      console.error('Get products error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch products' });
      return;
    }

    res.status(200).json({
      success: true,
      products: products || [],
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (error: any) {
    console.error('Get Products Error:', error);
    res.status(500).json({ success: false, message: 'An error occurred' });
  }
};

/**
 * Get a single product by ID
 * GET /api/farmer/products/:id
 */
export const getProductById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { farmer } = await getFarmerForUser(req.user.id);
    if (!farmer) {
      res.status(404).json({ success: false, message: 'Farmer profile not found' });
      return;
    }

    const { data: product, error } = await supabase
      .from('products')
      .select('*, product_images(id, image_url, alt_text, is_primary, position)')
      .eq('id', req.params.id)
      .eq('farmer_id', farmer.id)
      .single();

    if (error || !product) {
      res.status(404).json({ success: false, message: 'Product not found' });
      return;
    }

    res.status(200).json({ success: true, product });
  } catch (error: any) {
    console.error('Get Product Error:', error);
    res.status(500).json({ success: false, message: 'An error occurred' });
  }
};

/**
 * Create a new product
 * POST /api/farmer/products
 */
export const createProduct = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { farmer } = await getFarmerForUser(req.user.id);
    if (!farmer) {
      res.status(404).json({ success: false, message: 'Farmer profile not found' });
      return;
    }

    const { error: valError, value } = validate(productSchema, req.body);
    if (valError) {
      res.status(400).json({ success: false, message: valError, field: 'validation' });
      return;
    }

    // Generate unique slug
    let slug = generateSlug(value.name);
    const { data: existingSlug } = await supabase
      .from('products')
      .select('slug')
      .eq('slug', slug)
      .limit(1);

    if (existingSlug && existingSlug.length > 0) {
      slug = `${slug}-${Date.now().toString(36)}`;
    }

    const { data: product, error: insertError } = await supabase
      .from('products')
      .insert({
        farmer_id: farmer.id,
        category_id: value.category_id || null,
        name: value.name.trim(),
        slug,
        description: value.description?.trim() || null,
        price: value.price,
        compare_at_price: value.compare_at_price || null,
        unit: value.unit || 'kg',
        min_order_quantity: value.min_order_quantity || 1,
        max_order_quantity: value.max_order_quantity || null,
        stock_quantity: value.stock_quantity || 0,
        is_in_stock: (value.stock_quantity || 0) > 0,
        is_organic: value.is_organic || false,
        nutritional_info: value.nutritional_info?.trim() || null,
        harvest_date: value.harvest_date || null,
        tags: value.tags || [],
        status: value.status || 'active',
      })
      .select()
      .single();

    if (insertError) {
      console.error('Product creation error:', insertError);
      res.status(500).json({ success: false, message: 'Failed to create product' });
      return;
    }

    console.log(`✅ Product created: ${value.name} by farmer ${farmer.farm_name}`);

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product,
    });
  } catch (error: any) {
    console.error('Create Product Error:', error);
    res.status(500).json({ success: false, message: 'An error occurred' });
  }
};

/**
 * Update a product
 * PUT /api/farmer/products/:id
 */
export const updateProduct = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { farmer } = await getFarmerForUser(req.user.id);
    if (!farmer) {
      res.status(404).json({ success: false, message: 'Farmer profile not found' });
      return;
    }

    // Verify product belongs to farmer
    const { data: existingProduct } = await supabase
      .from('products')
      .select('id')
      .eq('id', req.params.id)
      .eq('farmer_id', farmer.id)
      .single();

    if (!existingProduct) {
      res.status(404).json({ success: false, message: 'Product not found' });
      return;
    }

    const { error: valError, value } = validate(updateProductSchema, req.body);
    if (valError) {
      res.status(400).json({ success: false, message: valError, field: 'validation' });
      return;
    }

    // Build update data
    const updateData: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      if (val !== undefined) {
        updateData[key] = typeof val === 'string' ? val.trim() : val;
      }
    }

    // Update slug if name changed
    if (value.name) {
      updateData.slug = generateSlug(value.name);
    }

    // Update is_in_stock based on stock_quantity if provided
    if (value.stock_quantity !== undefined) {
      updateData.is_in_stock = value.stock_quantity > 0;
    }

    const { data: product, error: updateError } = await supabase
      .from('products')
      .update(updateData)
      .eq('id', req.params.id)
      .eq('farmer_id', farmer.id)
      .select()
      .single();

    if (updateError) {
      console.error('Product update error:', updateError);
      res.status(500).json({ success: false, message: 'Failed to update product' });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      product,
    });
  } catch (error: any) {
    console.error('Update Product Error:', error);
    res.status(500).json({ success: false, message: 'An error occurred' });
  }
};

/**
 * Delete a product
 * DELETE /api/farmer/products/:id
 */
export const deleteProduct = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { farmer } = await getFarmerForUser(req.user.id);
    if (!farmer) {
      res.status(404).json({ success: false, message: 'Farmer profile not found' });
      return;
    }

    // Verify product belongs to farmer
    const { data: product } = await supabase
      .from('products')
      .select('id, name')
      .eq('id', req.params.id)
      .eq('farmer_id', farmer.id)
      .single();

    if (!product) {
      res.status(404).json({ success: false, message: 'Product not found' });
      return;
    }

    // Delete all product images from Cloudinary first
    const { data: productImages } = await supabase
      .from('product_images')
      .select('id, position')
      .eq('product_id', product.id);

    if (productImages && productImages.length > 0) {
      for (const img of productImages) {
        try {
          await deleteProductImage(farmer.id, product.id, img.position);
        } catch (e) {
          console.warn(`Failed to delete Cloudinary image for product ${product.id} position ${img.position}:`, e);
        }
      }
      console.log(`🗑️ Deleted ${productImages.length} Cloudinary image(s) for product: ${product.name}`);
    }

    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', req.params.id)
      .eq('farmer_id', farmer.id);

    if (error) {
      console.error('Product delete error:', error);
      res.status(500).json({ success: false, message: 'Failed to delete product' });
      return;
    }

    console.log(`🗑️ Product deleted: ${product.name}`);

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error: any) {
    console.error('Delete Product Error:', error);
    res.status(500).json({ success: false, message: 'An error occurred' });
  }
};

// ============================================
// FARMER ORDERS
// ============================================

/**
 * Get farmer's orders
 * GET /api/farmer/orders
 */
export const getOrders = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { farmer } = await getFarmerForUser(req.user.id);
    if (!farmer) {
      res.status(404).json({ success: false, message: 'Farmer profile not found' });
      return;
    }

    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
    const offset = (page - 1) * limit;
    const status = req.query.status as string;

    let query = supabase
      .from('orders')
      .select(`
        *,
        order_items(id, product_name, product_image, quantity, unit, unit_price, total_price)
      `, { count: 'exact' })
      .eq('farmer_id', farmer.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (status) {
      query = query.eq('status', status);
    }

    const { data: orders, count, error } = await query;

    if (error) {
      console.error('Get orders error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch orders' });
      return;
    }

    res.status(200).json({
      success: true,
      orders: orders || [],
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (error: any) {
    console.error('Get Orders Error:', error);
    res.status(500).json({ success: false, message: 'An error occurred' });
  }
};

/**
 * Update order status
 * PUT /api/farmer/orders/:id/status
 */
export const updateOrderStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { farmer } = await getFarmerForUser(req.user.id);
    if (!farmer) {
      res.status(404).json({ success: false, message: 'Farmer profile not found' });
      return;
    }

    const { status } = req.body;
    const validStatuses = ['confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'];

    if (!status || !validStatuses.includes(status)) {
      res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
      });
      return;
    }

    // Verify order belongs to farmer
    const { data: existingOrder } = await supabase
      .from('orders')
      .select('id, status')
      .eq('id', req.params.id)
      .eq('farmer_id', farmer.id)
      .single();

    if (!existingOrder) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }

    const updateData: Record<string, unknown> = { status };
    if (status === 'cancelled') {
      updateData.cancelled_at = new Date().toISOString();
      updateData.cancelled_by = req.user.id;
      updateData.cancellation_reason = req.body.reason || 'Cancelled by farmer';
    }

    const { data: order, error } = await supabase
      .from('orders')
      .update(updateData)
      .eq('id', req.params.id)
      .eq('farmer_id', farmer.id)
      .select()
      .single();

    if (error) {
      console.error('Order status update error:', error);
      res.status(500).json({ success: false, message: 'Failed to update order status' });
      return;
    }

    res.status(200).json({
      success: true,
      message: `Order status updated to ${status}`,
      order,
    });
  } catch (error: any) {
    console.error('Update Order Status Error:', error);
    res.status(500).json({ success: false, message: 'An error occurred' });
  }
};

// ============================================
// DOCUMENT VERIFICATION
// ============================================

/**
 * Document status type for verification_documents JSONB
 * Structure: { aadhar: DocEntry, pan: DocEntry, photo: DocEntry }
 */
interface DocEntry {
  url: string;
  status: 'pending' | 'approved' | 'rejected';
  rejection_reason?: string;
  uploaded_at: string;
}

/**
 * Upload a verification document (Aadhar, PAN, or photo)
 * POST /api/farmer/documents/upload
 * Body: multipart/form-data with 'document' file AND 'doc_type' field
 * For photo: can also accept base64 in body as 'image_data'
 */
export const uploadDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { farmer } = await getFarmerForUser(req.user.id);
    if (!farmer) {
      res.status(404).json({ success: false, message: 'Farmer profile not found. Complete onboarding first.' });
      return;
    }

    const docType = req.body.doc_type as string;
    if (!docType || !['aadhar', 'pan', 'photo'].includes(docType)) {
      res.status(400).json({ success: false, message: 'doc_type must be one of: aadhar, pan, photo' });
      return;
    }

    let imageData: Buffer | string | null = null;

    // For camera photo, accept base64 data URL from body
    if (req.body.image_data && typeof req.body.image_data === 'string') {
      imageData = req.body.image_data;
    } else if (req.file) {
      imageData = req.file.buffer;
    }

    if (!imageData) {
      res.status(400).json({ success: false, message: 'No image provided. Upload a file or send base64 image_data.' });
      return;
    }

    // Upload to Cloudinary in farmerdoc/{farmerId} folder
    const uploadResult = await uploadFarmerDocument(
      imageData,
      farmer.id,
      docType as 'aadhar' | 'pan' | 'photo'
    );

    if (!uploadResult.success) {
      res.status(500).json({ success: false, message: uploadResult.error || 'Failed to upload document' });
      return;
    }

    // Update verification_documents JSONB
    const currentDocs = (farmer.verification_documents || {}) as Record<string, DocEntry>;
    currentDocs[docType] = {
      url: uploadResult.url!,
      status: 'pending',
      uploaded_at: new Date().toISOString(),
    };

    // Reset is_verified so admin must re-verify after any document change
    const { data: updatedFarmer, error: updateError } = await supabase
      .from('farmers')
      .update({ verification_documents: currentDocs, is_verified: false })
      .eq('id', farmer.id)
      .select()
      .single();

    if (updateError) {
      console.error('Document update error:', updateError);
      res.status(500).json({ success: false, message: 'Failed to save document info' });
      return;
    }

    console.log(`✅ Farmer doc uploaded: ${docType} for user ${req.user.email}`);

    res.status(200).json({
      success: true,
      message: `${docType.charAt(0).toUpperCase() + docType.slice(1)} uploaded successfully`,
      doc_type: docType,
      url: uploadResult.url,
      verification_documents: updatedFarmer.verification_documents,
    });
  } catch (error: any) {
    console.error('Upload Document Error:', error);
    res.status(500).json({ success: false, message: 'An error occurred while uploading document' });
  }
};

/**
 * Remove a verification document
 * DELETE /api/farmer/documents/:docType
 */
export const removeDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { farmer } = await getFarmerForUser(req.user.id);
    if (!farmer) {
      res.status(404).json({ success: false, message: 'Farmer profile not found' });
      return;
    }

    const docType = req.params.docType as string;
    if (!['aadhar', 'pan', 'photo'].includes(docType)) {
      res.status(400).json({ success: false, message: 'doc_type must be one of: aadhar, pan, photo' });
      return;
    }

    const currentDocs = (farmer.verification_documents || {}) as Record<string, DocEntry>;
    const doc = currentDocs[docType];

    if (!doc?.url) {
      res.status(400).json({ success: false, message: `No ${docType} document to remove` });
      return;
    }

    // Delete from Cloudinary
    await deleteFarmerDocument(farmer.id, docType);

    // Remove from JSONB
    delete currentDocs[docType];

    const { error: updateError } = await supabase
      .from('farmers')
      .update({ verification_documents: currentDocs, is_verified: false })
      .eq('id', farmer.id);

    if (updateError) {
      console.error('Remove document DB error:', updateError);
      res.status(500).json({ success: false, message: 'Failed to update document record' });
      return;
    }

    console.log(`✅ Farmer doc removed: ${docType} for user ${req.user.email}`);

    res.status(200).json({
      success: true,
      message: `${docType.charAt(0).toUpperCase() + docType.slice(1)} removed successfully`,
    });
  } catch (error: any) {
    console.error('Remove Document Error:', error);
    res.status(500).json({ success: false, message: 'An error occurred while removing document' });
  }
};

/**
 * Get verification status for the current farmer
 * GET /api/farmer/documents
 */
export const getDocuments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { farmer } = await getFarmerForUser(req.user.id);
    if (!farmer) {
      // No farmer record yet — return empty state so verification page renders
      res.status(200).json({
        success: true,
        verification_documents: {},
        location: { latitude: null, longitude: null, is_set: false },
        verification_status: 'incomplete',
        is_verified: false,
        checks: { aadhar: false, pan: false, photo: false, location: false },
        no_farmer_record: true,
      });
      return;
    }

    const docs = (farmer.verification_documents || {}) as Record<string, DocEntry>;
    const hasAadhar = !!docs.aadhar?.url;
    const hasPan = !!docs.pan?.url;
    const hasPhoto = !!docs.photo?.url;
    const hasLocation = !!(farmer.latitude && farmer.longitude);

    // Determine overall status
    const allUploaded = hasAadhar && hasPan && hasPhoto && hasLocation;
    const allApproved = hasAadhar && hasPan && hasPhoto &&
      docs.aadhar?.status === 'approved' &&
      docs.pan?.status === 'approved' &&
      docs.photo?.status === 'approved';
    const hasRejected = (docs.aadhar?.status === 'rejected') ||
      (docs.pan?.status === 'rejected') ||
      (docs.photo?.status === 'rejected');

    let verification_status: 'incomplete' | 'pending' | 'approved' | 'rejected' = 'incomplete';
    if (allApproved && hasLocation) {
      verification_status = 'approved';
    } else if (hasRejected) {
      verification_status = 'rejected';
    } else if (allUploaded) {
      verification_status = 'pending';
    }

    res.status(200).json({
      success: true,
      verification_documents: docs,
      location: {
        latitude: farmer.latitude,
        longitude: farmer.longitude,
        is_set: hasLocation,
      },
      verification_status,
      is_verified: farmer.is_verified,
      checks: {
        aadhar: hasAadhar,
        pan: hasPan,
        photo: hasPhoto,
        location: hasLocation,
      },
    });
  } catch (error: any) {
    console.error('Get Documents Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch documents' });
  }
};

/**
 * Update farmer location
 * PUT /api/farmer/documents/location
 */
export const updateLocation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { farmer } = await getFarmerForUser(req.user.id);
    if (!farmer) {
      res.status(404).json({ success: false, message: 'Farmer profile not found' });
      return;
    }

    const schema = Joi.object({
      latitude: Joi.number().min(-90).max(90).required(),
      longitude: Joi.number().min(-180).max(180).required(),
    });

    const { error: valError, value } = validate(schema, req.body);
    if (valError) {
      res.status(400).json({ success: false, message: valError });
      return;
    }

    const { data: updatedFarmer, error: updateError } = await supabase
      .from('farmers')
      .update({ latitude: value.latitude, longitude: value.longitude })
      .eq('id', farmer.id)
      .select()
      .single();

    if (updateError) {
      console.error('Location update error:', updateError);
      res.status(500).json({ success: false, message: 'Failed to update location' });
      return;
    }

    // Auto-verify if all docs are already approved and now location is set
    const docs = (updatedFarmer.verification_documents || {}) as Record<string, DocEntry>;
    const allApproved = ['aadhar', 'pan', 'photo'].every(
      (t) => docs[t]?.status === 'approved'
    );
    if (allApproved && !updatedFarmer.is_verified) {
      await supabase.from('farmers').update({ is_verified: true }).eq('id', farmer.id);
    }

    res.status(200).json({
      success: true,
      message: 'Location updated successfully',
      location: { latitude: updatedFarmer.latitude, longitude: updatedFarmer.longitude },
    });
  } catch (error: any) {
    console.error('Update Location Error:', error);
    res.status(500).json({ success: false, message: 'An error occurred' });
  }
};

/**
 * Submit all documents for verification (set "pending" state)
 * POST /api/farmer/documents/submit
 * Checks all docs + location are set before allowing submission
 */
export const submitDocuments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { farmer } = await getFarmerForUser(req.user.id);
    if (!farmer) {
      res.status(404).json({ success: false, message: 'Farmer profile not found' });
      return;
    }

    const docs = (farmer.verification_documents || {}) as Record<string, DocEntry>;
    const missing: string[] = [];
    if (!docs.aadhar?.url) missing.push('Aadhar card');
    if (!docs.pan?.url) missing.push('PAN card');
    if (!docs.photo?.url) missing.push('Live photo');
    if (!farmer.latitude || !farmer.longitude) missing.push('Location');

    if (missing.length > 0) {
      res.status(400).json({
        success: false,
        message: `Missing: ${missing.join(', ')}. Please complete all requirements.`,
        missing,
      });
      return;
    }

    // Set all uploaded docs to "pending" if not already approved
    for (const key of ['aadhar', 'pan', 'photo']) {
      if (docs[key] && docs[key].status !== 'approved') {
        docs[key].status = 'pending';
        delete docs[key].rejection_reason;
      }
    }

    const { error: updateError } = await supabase
      .from('farmers')
      .update({ verification_documents: docs })
      .eq('id', farmer.id);

    if (updateError) {
      console.error('Submit docs error:', updateError);
      res.status(500).json({ success: false, message: 'Failed to submit documents' });
      return;
    }

    console.log(`✅ Farmer documents submitted for verification: ${req.user.email}`);

    res.status(200).json({
      success: true,
      message: 'Documents submitted for verification. You will be notified once reviewed.',
    });
  } catch (error: any) {
    console.error('Submit Documents Error:', error);
    res.status(500).json({ success: false, message: 'An error occurred' });
  }
};

// ============================================
// PRODUCT IMAGES
// ============================================

/**
 * Upload product images
 * POST /api/farmer/products/:id/images
 * Accepts up to 5 images as base64 in req.body.images[]
 */
export const uploadProductImages = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { farmer } = await getFarmerForUser(req.user.id);
    if (!farmer) {
      res.status(404).json({ success: false, message: 'Farmer profile not found' });
      return;
    }

    const productId = req.params.id as string;

    // Verify product belongs to farmer
    const { data: product } = await supabase
      .from('products')
      .select('id')
      .eq('id', productId)
      .eq('farmer_id', farmer.id)
      .single();

    if (!product) {
      res.status(404).json({ success: false, message: 'Product not found' });
      return;
    }

    const { images } = req.body; // Array of { data: string (base64), is_primary?: boolean }
    if (!images || !Array.isArray(images) || images.length === 0) {
      res.status(400).json({ success: false, message: 'No images provided' });
      return;
    }

    if (images.length > 5) {
      res.status(400).json({ success: false, message: 'Maximum 5 images allowed' });
      return;
    }

    // Get current max position
    const { data: existingImages } = await supabase
      .from('product_images')
      .select('position')
      .eq('product_id', productId)
      .order('position', { ascending: false })
      .limit(1);

    let nextPosition = (existingImages && existingImages.length > 0) ? existingImages[0].position + 1 : 0;

    // Check total image count
    const { count: currentCount } = await supabase
      .from('product_images')
      .select('id', { count: 'exact' })
      .eq('product_id', productId);

    if ((currentCount || 0) + images.length > 5) {
      res.status(400).json({ success: false, message: `Can only have 5 images total. Currently ${currentCount || 0}.` });
      return;
    }

    const uploadedImages: any[] = [];

    for (const img of images) {
      const position = nextPosition++;
      const result = await uploadProductImage(img.data, farmer.id, productId, position);

      if (!result.success || !result.url) {
        console.error(`Failed to upload image at position ${position}:`, result.error);
        continue;
      }

      // If this is marked as primary, unset all existing primaries
      if (img.is_primary) {
        await supabase
          .from('product_images')
          .update({ is_primary: false })
          .eq('product_id', productId);
      }

      const { data: imgRow, error: insertError } = await supabase
        .from('product_images')
        .insert({
          product_id: productId,
          image_url: result.url,
          alt_text: null,
          position,
          is_primary: img.is_primary || (position === 0),
        })
        .select()
        .single();

      if (!insertError && imgRow) {
        uploadedImages.push(imgRow);
      }
    }

    console.log(`✅ Uploaded ${uploadedImages.length} images for product ${productId}`);

    res.status(200).json({
      success: true,
      message: `${uploadedImages.length} image(s) uploaded`,
      images: uploadedImages,
    });
  } catch (error) {
    console.error('Upload Product Images Error:', error);
    res.status(500).json({ success: false, message: 'An error occurred' });
  }
};

/**
 * Delete a product image
 * DELETE /api/farmer/products/:id/images/:imageId
 */
export const deleteProductImageHandler = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { farmer } = await getFarmerForUser(req.user.id);
    if (!farmer) {
      res.status(404).json({ success: false, message: 'Farmer profile not found' });
      return;
    }

    const productId = req.params.id as string;
    const imageId = req.params.imageId as string;

    // Verify product belongs to farmer
    const { data: product } = await supabase
      .from('products')
      .select('id')
      .eq('id', productId)
      .eq('farmer_id', farmer.id)
      .single();

    if (!product) {
      res.status(404).json({ success: false, message: 'Product not found' });
      return;
    }

    // Get image record
    const { data: imgRow } = await supabase
      .from('product_images')
      .select('*')
      .eq('id', imageId)
      .eq('product_id', productId)
      .single();

    if (!imgRow) {
      res.status(404).json({ success: false, message: 'Image not found' });
      return;
    }

    // Delete from Cloudinary
    await deleteProductImage(farmer.id, productId, imgRow.position);

    // Delete from DB
    await supabase.from('product_images').delete().eq('id', imageId);

    // If deleted was primary, set next image as primary
    if (imgRow.is_primary) {
      const { data: nextImg } = await supabase
        .from('product_images')
        .select('id')
        .eq('product_id', productId)
        .order('position', { ascending: true })
        .limit(1)
        .single();

      if (nextImg) {
        await supabase.from('product_images').update({ is_primary: true }).eq('id', nextImg.id);
      }
    }

    res.status(200).json({ success: true, message: 'Image deleted' });
  } catch (error) {
    console.error('Delete Product Image Error:', error);
    res.status(500).json({ success: false, message: 'An error occurred' });
  }
};

/**
 * Set primary image for a product
 * PATCH /api/farmer/products/:id/images/:imageId/primary
 */
export const setPrimaryImage = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { farmer } = await getFarmerForUser(req.user.id);
    if (!farmer) {
      res.status(404).json({ success: false, message: 'Farmer profile not found' });
      return;
    }

    const productId = req.params.id as string;
    const imageId = req.params.imageId as string;

    // Verify product belongs to farmer
    const { data: product } = await supabase
      .from('products')
      .select('id')
      .eq('id', productId)
      .eq('farmer_id', farmer.id)
      .single();

    if (!product) {
      res.status(404).json({ success: false, message: 'Product not found' });
      return;
    }

    // Verify image exists and belongs to this product
    const { data: imgRow } = await supabase
      .from('product_images')
      .select('id')
      .eq('id', imageId)
      .eq('product_id', productId)
      .single();

    if (!imgRow) {
      res.status(404).json({ success: false, message: 'Image not found' });
      return;
    }

    // Unset all primaries for this product
    await supabase
      .from('product_images')
      .update({ is_primary: false })
      .eq('product_id', productId);

    // Set the chosen image as primary
    await supabase
      .from('product_images')
      .update({ is_primary: true })
      .eq('id', imageId);

    res.status(200).json({ success: true, message: 'Primary image updated' });
  } catch (error) {
    console.error('Set Primary Image Error:', error);
    res.status(500).json({ success: false, message: 'An error occurred' });
  }
};

// ============================================
// PUBLIC CATEGORIES (for farmer product form)
// ============================================

/**
 * Get active categories
 * GET /api/farmer/categories
 */
export const getCategories = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { data, error } = await supabase
      .from('categories')
      .select('id, name, slug, icon, display_order')
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .order('name', { ascending: true });

    if (error) {
      console.error('Get categories error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch categories' });
      return;
    }

    res.status(200).json({ success: true, categories: data || [] });
  } catch (error) {
    console.error('Get Categories Error:', error);
    res.status(500).json({ success: false, message: 'An error occurred' });
  }
};

export default {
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
};
