/**
 * Admin Controller
 * Handles admin dashboard, user/farmer/product/order/category management
 */

import { Response } from 'express';
import { supabase } from '../config/supabase.js';
import { AuthRequest } from '../types/auth.js';
import Joi from 'joi';
import { validate } from '../utils/validation.js';

// ============================================
// VALIDATION SCHEMAS
// ============================================

const updateUserRoleSchema = Joi.object({
  role: Joi.string().valid('customer', 'farmer', 'admin').required().messages({
    'any.only': 'Role must be customer, farmer, or admin',
    'any.required': 'Role is required',
  }),
});

const updateUserStatusSchema = Joi.object({
  is_active: Joi.boolean().required().messages({
    'any.required': 'Active status is required',
  }),
});

const updateFarmerVerificationSchema = Joi.object({
  is_verified: Joi.boolean().required().messages({
    'any.required': 'Verification status is required',
  }),
});

const updateProductStatusSchema = Joi.object({
  status: Joi.string().valid('active', 'inactive', 'out_of_stock', 'pending').required().messages({
    'any.only': 'Invalid product status',
    'any.required': 'Status is required',
  }),
});

const updateProductFeaturedSchema = Joi.object({
  featured: Joi.boolean().required().messages({
    'any.required': 'Featured status is required',
  }),
});

const updateOrderStatusSchema = Joi.object({
  status: Joi.string().valid(
    'pending', 'confirmed', 'processing', 'packed', 'shipped',
    'out_for_delivery', 'delivered', 'cancelled', 'refunded'
  ).required().messages({
    'any.only': 'Invalid order status',
    'any.required': 'Status is required',
  }),
});

const categorySchema = Joi.object({
  name: Joi.string().min(2).max(100).required().messages({
    'string.min': 'Category name must be at least 2 characters',
    'string.max': 'Category name cannot exceed 100 characters',
    'any.required': 'Category name is required',
  }),
  description: Joi.string().max(500).optional().allow(''),
  image_url: Joi.string().uri().optional().allow(''),
  icon: Joi.string().max(50).optional().allow(''),
  parent_id: Joi.string().uuid().optional().allow(null),
  display_order: Joi.number().integer().min(0).optional(),
  is_active: Joi.boolean().optional(),
});

const updateCategorySchema = Joi.object({
  name: Joi.string().min(2).max(100).optional(),
  description: Joi.string().max(500).optional().allow(''),
  image_url: Joi.string().uri().optional().allow('', null),
  icon: Joi.string().max(50).optional().allow('', null),
  parent_id: Joi.string().uuid().optional().allow(null),
  display_order: Joi.number().integer().min(0).optional(),
  is_active: Joi.boolean().optional(),
});

// ============================================
// DASHBOARD
// ============================================

/**
 * Get Admin Dashboard Stats
 * GET /api/admin/dashboard
 */
export const getDashboard = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Fetch all stats in parallel
    const [
      usersResult,
      farmersResult,
      productsResult,
      ordersResult,
      revenueResult,
      categoriesResult,
      recentUsersResult,
      recentOrdersResult,
    ] = await Promise.all([
      // Total users by role
      supabase.from('profiles').select('role', { count: 'exact' }),
      // Total farmers
      supabase.from('farmers').select('id, is_verified, is_active', { count: 'exact' }),
      // Total products
      supabase.from('products').select('id, status, featured', { count: 'exact' }),
      // Total orders
      supabase.from('orders').select('id, status, total_amount, payment_status', { count: 'exact' }),
      // Revenue (delivered & paid orders)
      supabase
        .from('orders')
        .select('total_amount')
        .eq('status', 'delivered')
        .eq('payment_status', 'paid'),
      // Total categories
      supabase.from('categories').select('id', { count: 'exact' }),
      // Recent users (last 10)
      supabase
        .from('profiles')
        .select('id, email, username, phone, role, is_active, avatar_url, created_at')
        .order('created_at', { ascending: false })
        .limit(10),
      // Recent orders (last 10)
      supabase
        .from('orders')
        .select(`
          id, order_number, status, payment_status, total_amount, created_at, customer_id,
          farmer:farmers!orders_farmer_id_fkey(farm_name)
        `)
        .order('created_at', { ascending: false })
        .limit(10),
    ]);

    // Hydrate recent orders with customer profiles
    const recentOrders = recentOrdersResult.data || [];
    if (recentOrders.length > 0) {
      const customerIds = [...new Set(recentOrders.map((o: any) => o.customer_id).filter(Boolean))];
      const { data: customerProfiles } = await supabase
        .from('profiles')
        .select('id, email, username')
        .in('id', customerIds);
      const cpMap = new Map((customerProfiles || []).map((p: any) => [p.id, p]));
      recentOrders.forEach((o: any) => {
        o.customer = cpMap.get(o.customer_id) || null;
      });
    }

    // Calculate user counts by role
    const users = usersResult.data || [];
    const totalUsers = users.length;
    const customerCount = users.filter((u: any) => u.role === 'customer').length;
    const farmerCount = users.filter((u: any) => u.role === 'farmer').length;
    const adminCount = users.filter((u: any) => u.role === 'admin').length;

    // Farmer stats
    const farmers = farmersResult.data || [];
    const totalFarmers = farmers.length;
    const verifiedFarmers = farmers.filter((f: any) => f.is_verified).length;
    const pendingFarmers = farmers.filter((f: any) => !f.is_verified).length;

    // Product stats
    const products = productsResult.data || [];
    const totalProducts = products.length;
    const activeProducts = products.filter((p: any) => p.status === 'active').length;
    const pendingProducts = products.filter((p: any) => p.status === 'pending').length;
    const featuredProducts = products.filter((p: any) => p.featured).length;

    // Order stats
    const orders = ordersResult.data || [];
    const totalOrders = orders.length;
    const pendingOrders = orders.filter((o: any) => o.status === 'pending').length;
    const deliveredOrders = orders.filter((o: any) => o.status === 'delivered').length;
    const cancelledOrders = orders.filter((o: any) => o.status === 'cancelled').length;

    // Revenue
    const revenueData = revenueResult.data || [];
    const totalRevenue = revenueData.reduce((sum: number, o: any) => sum + (parseFloat(o.total_amount) || 0), 0);

    res.status(200).json({
      success: true,
      data: {
        stats: {
          users: {
            total: totalUsers,
            customers: customerCount,
            farmers: farmerCount,
            admins: adminCount,
          },
          farmers: {
            total: totalFarmers,
            verified: verifiedFarmers,
            pending: pendingFarmers,
          },
          products: {
            total: totalProducts,
            active: activeProducts,
            pending: pendingProducts,
            featured: featuredProducts,
          },
          orders: {
            total: totalOrders,
            pending: pendingOrders,
            delivered: deliveredOrders,
            cancelled: cancelledOrders,
          },
          revenue: {
            total: totalRevenue,
          },
          categories: {
            total: categoriesResult.count || 0,
          },
        },
        recentUsers: recentUsersResult.data || [],
        recentOrders: recentOrdersResult.data || [],
      },
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard stats',
    });
  }
};

// ============================================
// USER MANAGEMENT
// ============================================

/**
 * Get All Users (with pagination & filters)
 * GET /api/admin/users?page=1&limit=20&role=customer&search=email
 */
export const getUsers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const role = req.query.role as string;
    const search = req.query.search as string;
    const isActive = req.query.is_active as string;
    const offset = (page - 1) * limit;

    let query = supabase
      .from('profiles')
      .select('id, email, username, phone, avatar_url, role, is_verified, is_active, created_at, updated_at, last_login_at', { count: 'exact' });

    if (role && ['customer', 'farmer', 'admin'].includes(role)) {
      query = query.eq('role', role);
    }

    if (isActive !== undefined) {
      query = query.eq('is_active', isActive === 'true');
    }

    if (search) {
      query = query.or(`email.ilike.%${search}%,username.ilike.%${search}%,phone.ilike.%${search}%`);
    }

    query = query.order('created_at', { ascending: false }).range(offset, offset + limit - 1);

    const { data, count, error } = await query;

    if (error) {
      console.error('Get users error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch users' });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        users: data || [],
        pagination: {
          page,
          limit,
          total: count || 0,
          totalPages: Math.ceil((count || 0) / limit),
        },
      },
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch users' });
  }
};

/**
 * Get User by ID
 * GET /api/admin/users/:id
 */
export const getUserById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const { data: user, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    // If user is a farmer, also fetch farmer data
    let farmerData = null;
    if (user.role === 'farmer') {
      const { data } = await supabase
        .from('farmers')
        .select('*')
        .eq('user_id', id)
        .single();
      farmerData = data;
    }

    res.status(200).json({
      success: true,
      data: { user, farmer: farmerData },
    });
  } catch (error) {
    console.error('Get user by ID error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch user' });
  }
};

/**
 * Update User Role
 * PUT /api/admin/users/:id/role
 */
export const updateUserRole = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { error: validationError } = validate(updateUserRoleSchema, req.body);
    if (validationError) {
      res.status(400).json({ success: false, message: validationError });
      return;
    }

    const { role } = req.body;

    // Prevent admin from changing own role
    if (id === req.user?.id) {
      res.status(400).json({ success: false, message: 'Cannot change your own role' });
      return;
    }

    const { data, error } = await supabase
      .from('profiles')
      .update({ role })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Update user role error:', error);
      res.status(500).json({ success: false, message: 'Failed to update user role' });
      return;
    }

    res.status(200).json({
      success: true,
      message: `User role updated to ${role}`,
      data: { user: data },
    });
  } catch (error) {
    console.error('Update user role error:', error);
    res.status(500).json({ success: false, message: 'Failed to update user role' });
  }
};

/**
 * Update User Active Status (activate/deactivate)
 * PUT /api/admin/users/:id/status
 */
export const updateUserStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { error: validationError } = validate(updateUserStatusSchema, req.body);
    if (validationError) {
      res.status(400).json({ success: false, message: validationError });
      return;
    }

    const { is_active } = req.body;

    // Prevent admin from deactivating self
    if (id === req.user?.id) {
      res.status(400).json({ success: false, message: 'Cannot change your own status' });
      return;
    }

    const { data, error } = await supabase
      .from('profiles')
      .update({ is_active })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Update user status error:', error);
      res.status(500).json({ success: false, message: 'Failed to update user status' });
      return;
    }

    res.status(200).json({
      success: true,
      message: `User ${is_active ? 'activated' : 'deactivated'} successfully`,
      data: { user: data },
    });
  } catch (error) {
    console.error('Update user status error:', error);
    res.status(500).json({ success: false, message: 'Failed to update user status' });
  }
};

// ============================================
// FARMER MANAGEMENT
// ============================================

/**
 * Get All Farmers (with pagination & filters)
 * GET /api/admin/farmers?page=1&limit=20&is_verified=true&search=farm
 */
export const getFarmers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const isVerified = req.query.is_verified as string;
    const isActive = req.query.is_active as string;
    const search = req.query.search as string;
    const offset = (page - 1) * limit;

    // Fetch farmers without FK join (farmers.user_id → auth.users, not profiles)
    let query = supabase
      .from('farmers')
      .select('*', { count: 'exact' });

    if (isVerified !== undefined) {
      query = query.eq('is_verified', isVerified === 'true');
    }

    if (isActive !== undefined) {
      query = query.eq('is_active', isActive === 'true');
    }

    if (search) {
      query = query.or(`farm_name.ilike.%${search}%,city.ilike.%${search}%,state.ilike.%${search}%`);
    }

    query = query.order('created_at', { ascending: false }).range(offset, offset + limit - 1);

    const { data: farmers, count, error } = await query;

    if (error) {
      console.error('Get farmers error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch farmers' });
      return;
    }

    // Hydrate with profile data (profiles.id = farmers.user_id)
    let farmersWithProfiles = farmers || [];
    if (farmersWithProfiles.length > 0) {
      const userIds = farmersWithProfiles.map((f: any) => f.user_id);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, email, username, phone, avatar_url, is_active')
        .in('id', userIds);

      const profileMap = new Map((profiles || []).map((p: any) => [p.id, p]));
      farmersWithProfiles = farmersWithProfiles.map((f: any) => ({
        ...f,
        profile: profileMap.get(f.user_id) || null,
      }));
    }

    res.status(200).json({
      success: true,
      data: {
        farmers: farmersWithProfiles,
        pagination: {
          page,
          limit,
          total: count || 0,
          totalPages: Math.ceil((count || 0) / limit),
        },
      },
    });
  } catch (error) {
    console.error('Get farmers error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch farmers' });
  }
};

/**
 * Update Farmer Verification
 * PUT /api/admin/farmers/:id/verify
 */
export const updateFarmerVerification = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { error: validationError } = validate(updateFarmerVerificationSchema, req.body);
    if (validationError) {
      res.status(400).json({ success: false, message: validationError });
      return;
    }

    const { is_verified } = req.body;

    const { data, error } = await supabase
      .from('farmers')
      .update({ is_verified })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Update farmer verification error:', error);
      res.status(500).json({ success: false, message: 'Failed to update farmer verification' });
      return;
    }

    res.status(200).json({
      success: true,
      message: `Farmer ${is_verified ? 'verified' : 'unverified'} successfully`,
      data: { farmer: data },
    });
  } catch (error) {
    console.error('Update farmer verification error:', error);
    res.status(500).json({ success: false, message: 'Failed to update farmer verification' });
  }
};

/**
 * Update Farmer Active Status
 * PUT /api/admin/farmers/:id/status
 */
export const updateFarmerStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { error: validationError } = validate(updateUserStatusSchema, req.body);
    if (validationError) {
      res.status(400).json({ success: false, message: validationError });
      return;
    }

    const { is_active } = req.body;

    const { data, error } = await supabase
      .from('farmers')
      .update({ is_active })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Update farmer status error:', error);
      res.status(500).json({ success: false, message: 'Failed to update farmer status' });
      return;
    }

    res.status(200).json({
      success: true,
      message: `Farmer ${is_active ? 'activated' : 'deactivated'} successfully`,
      data: { farmer: data },
    });
  } catch (error) {
    console.error('Update farmer status error:', error);
    res.status(500).json({ success: false, message: 'Failed to update farmer status' });
  }
};

// ============================================
// PRODUCT MANAGEMENT
// ============================================

/**
 * Get All Products (admin view with filters)
 * GET /api/admin/products?page=1&limit=20&status=active&featured=true&search=tomato
 */
export const getProducts = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const status = req.query.status as string;
    const featured = req.query.featured as string;
    const search = req.query.search as string;
    const farmerId = req.query.farmer_id as string;
    const offset = (page - 1) * limit;

    let query = supabase
      .from('products')
      .select(`
        *,
        farmer:farmers!products_farmer_id_fkey(id, farm_name, user_id),
        category:categories!products_category_id_fkey(id, name),
        images:product_images(id, image_url, is_primary, position)
      `, { count: 'exact' });

    if (status && ['active', 'inactive', 'out_of_stock', 'pending'].includes(status)) {
      query = query.eq('status', status);
    }

    if (featured !== undefined) {
      query = query.eq('featured', featured === 'true');
    }

    if (farmerId) {
      query = query.eq('farmer_id', farmerId);
    }

    if (search) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);
    }

    query = query.order('created_at', { ascending: false }).range(offset, offset + limit - 1);

    const { data, count, error } = await query;

    if (error) {
      console.error('Get products error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch products' });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        products: data || [],
        pagination: {
          page,
          limit,
          total: count || 0,
          totalPages: Math.ceil((count || 0) / limit),
        },
      },
    });
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch products' });
  }
};

/**
 * Update Product Status
 * PUT /api/admin/products/:id/status
 */
export const updateProductStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { error: validationError } = validate(updateProductStatusSchema, req.body);
    if (validationError) {
      res.status(400).json({ success: false, message: validationError });
      return;
    }

    const { status } = req.body;

    const { data, error } = await supabase
      .from('products')
      .update({ status })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Update product status error:', error);
      res.status(500).json({ success: false, message: 'Failed to update product status' });
      return;
    }

    res.status(200).json({
      success: true,
      message: `Product status updated to ${status}`,
      data: { product: data },
    });
  } catch (error) {
    console.error('Update product status error:', error);
    res.status(500).json({ success: false, message: 'Failed to update product status' });
  }
};

/**
 * Toggle Product Featured
 * PUT /api/admin/products/:id/featured
 */
export const updateProductFeatured = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { error: validationError } = validate(updateProductFeaturedSchema, req.body);
    if (validationError) {
      res.status(400).json({ success: false, message: validationError });
      return;
    }

    const { featured } = req.body;

    const { data, error } = await supabase
      .from('products')
      .update({ featured })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Update product featured error:', error);
      res.status(500).json({ success: false, message: 'Failed to update product featured status' });
      return;
    }

    res.status(200).json({
      success: true,
      message: `Product ${featured ? 'featured' : 'unfeatured'} successfully`,
      data: { product: data },
    });
  } catch (error) {
    console.error('Update product featured error:', error);
    res.status(500).json({ success: false, message: 'Failed to update product featured status' });
  }
};

/**
 * Delete Product (admin override)
 * DELETE /api/admin/products/:id
 */
export const deleteProduct = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    // Delete product images first
    await supabase.from('product_images').delete().eq('product_id', id);

    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Delete product error:', error);
      res.status(500).json({ success: false, message: 'Failed to delete product' });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete product' });
  }
};

// ============================================
// ORDER MANAGEMENT
// ============================================

/**
 * Get All Orders (admin view with filters)
 * GET /api/admin/orders?page=1&limit=20&status=pending&payment_status=paid
 */
export const getOrders = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const status = req.query.status as string;
    const paymentStatus = req.query.payment_status as string;
    const search = req.query.search as string;
    const offset = (page - 1) * limit;

    let query = supabase
      .from('orders')
      .select(`
        *,
        farmer:farmers!orders_farmer_id_fkey(id, farm_name, user_id),
        items:order_items(id, product_name, product_image, quantity, unit, unit_price, total_price)
      `, { count: 'exact' });

    if (status) {
      query = query.eq('status', status);
    }

    if (paymentStatus) {
      query = query.eq('payment_status', paymentStatus);
    }

    if (search) {
      query = query.or(`order_number.ilike.%${search}%`);
    }

    query = query.order('created_at', { ascending: false }).range(offset, offset + limit - 1);

    const { data, count, error } = await query;

    if (error) {
      console.error('Get orders error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch orders' });
      return;
    }

    // Hydrate orders with customer profiles
    let orders = data || [];
    if (orders.length > 0) {
      const customerIds = [...new Set(orders.map((o: any) => o.customer_id).filter(Boolean))];
      const { data: customerProfiles } = await supabase
        .from('profiles')
        .select('id, email, username, phone, avatar_url')
        .in('id', customerIds);
      const cpMap = new Map((customerProfiles || []).map((p: any) => [p.id, p]));
      orders = orders.map((o: any) => ({ ...o, customer: cpMap.get(o.customer_id) || null }));
    }

    res.status(200).json({
      success: true,
      data: {
        orders,
        pagination: {
          page,
          limit,
          total: count || 0,
          totalPages: Math.ceil((count || 0) / limit),
        },
      },
    });
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch orders' });
  }
};

/**
 * Get Order by ID (full details)
 * GET /api/admin/orders/:id
 */
export const getOrderById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const { data: order, error } = await supabase
      .from('orders')
      .select(`
        *,
        farmer:farmers!orders_farmer_id_fkey(id, farm_name, user_id, city, state),
        address:user_addresses!orders_address_id_fkey(*),
        items:order_items(id, product_id, product_name, product_image, quantity, unit, unit_price, total_price)
      `)
      .eq('id', id)
      .single();

    if (error || !order) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }

    // Hydrate with customer profile
    if (order.customer_id) {
      const { data: customerProfile } = await supabase
        .from('profiles')
        .select('id, email, username, phone, avatar_url')
        .eq('id', order.customer_id)
        .single();
      (order as any).customer = customerProfile || null;
    }

    res.status(200).json({
      success: true,
      data: { order },
    });
  } catch (error) {
    console.error('Get order by ID error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch order' });
  }
};

/**
 * Update Order Status (admin override)
 * PUT /api/admin/orders/:id/status
 */
export const updateOrderStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { error: validationError } = validate(updateOrderStatusSchema, req.body);
    if (validationError) {
      res.status(400).json({ success: false, message: validationError });
      return;
    }

    const { status } = req.body;

    const updateData: any = { status };
    if (status === 'cancelled') {
      updateData.cancelled_at = new Date().toISOString();
      updateData.cancelled_by = req.user?.id;
      updateData.cancellation_reason = req.body.reason || 'Cancelled by admin';
    }

    const { data, error } = await supabase
      .from('orders')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Update order status error:', error);
      res.status(500).json({ success: false, message: 'Failed to update order status' });
      return;
    }

    res.status(200).json({
      success: true,
      message: `Order status updated to ${status}`,
      data: { order: data },
    });
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({ success: false, message: 'Failed to update order status' });
  }
};

// ============================================
// CATEGORY MANAGEMENT
// ============================================

/**
 * Get All Categories
 * GET /api/admin/categories
 */
export const getCategories = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('display_order', { ascending: true })
      .order('name', { ascending: true });

    if (error) {
      console.error('Get categories error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch categories' });
      return;
    }

    res.status(200).json({
      success: true,
      data: { categories: data || [] },
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch categories' });
  }
};

/**
 * Create Category
 * POST /api/admin/categories
 */
export const createCategory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { error: validationError } = validate(categorySchema, req.body);
    if (validationError) {
      res.status(400).json({ success: false, message: validationError });
      return;
    }

    const { name, description, image_url, icon, parent_id, display_order, is_active } = req.body;

    // Generate slug from name
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    // Check if slug already exists
    const { data: existing } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', slug)
      .single();

    if (existing) {
      res.status(409).json({ success: false, message: 'A category with this name already exists' });
      return;
    }

    const { data, error } = await supabase
      .from('categories')
      .insert({
        name,
        slug,
        description: description || null,
        image_url: image_url || null,
        icon: icon || null,
        parent_id: parent_id || null,
        display_order: display_order || 0,
        is_active: is_active !== undefined ? is_active : true,
      })
      .select()
      .single();

    if (error) {
      console.error('Create category error:', error);
      res.status(500).json({ success: false, message: 'Failed to create category' });
      return;
    }

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: { category: data },
    });
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({ success: false, message: 'Failed to create category' });
  }
};

/**
 * Update Category
 * PUT /api/admin/categories/:id
 */
export const updateCategory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { error: validationError } = validate(updateCategorySchema, req.body);
    if (validationError) {
      res.status(400).json({ success: false, message: validationError });
      return;
    }

    const updateData: any = { ...req.body };

    // Regenerate slug if name changed
    if (updateData.name) {
      updateData.slug = updateData.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

      // Check if new slug already exists (for different category)
      const { data: existing } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', updateData.slug)
        .neq('id', id)
        .single();

      if (existing) {
        res.status(409).json({ success: false, message: 'A category with this name already exists' });
        return;
      }
    }

    const { data, error } = await supabase
      .from('categories')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Update category error:', error);
      res.status(500).json({ success: false, message: 'Failed to update category' });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      data: { category: data },
    });
  } catch (error) {
    console.error('Update category error:', error);
    res.status(500).json({ success: false, message: 'Failed to update category' });
  }
};

/**
 * Delete Category
 * DELETE /api/admin/categories/:id
 */
export const deleteCategory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    // Check if category has products
    const { count } = await supabase
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('category_id', id);

    if (count && count > 0) {
      res.status(400).json({
        success: false,
        message: `Cannot delete category with ${count} associated product(s). Remove or reassign products first.`,
      });
      return;
    }

    // Check for child categories
    const { count: childCount } = await supabase
      .from('categories')
      .select('id', { count: 'exact', head: true })
      .eq('parent_id', id);

    if (childCount && childCount > 0) {
      res.status(400).json({
        success: false,
        message: `Cannot delete category with ${childCount} sub-categories. Remove sub-categories first.`,
      });
      return;
    }

    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Delete category error:', error);
      res.status(500).json({ success: false, message: 'Failed to delete category' });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Category deleted successfully',
    });
  } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete category' });
  }
};

// ============================================
// FARMER DOCUMENT VERIFICATION
// ============================================

interface VerificationDoc {
  url: string;
  status: 'pending' | 'approved' | 'rejected';
  rejection_reason?: string;
  uploaded_at: string;
  reviewed_at?: string;
  reviewed_by?: string;
}

/**
 * Get farmer's verification documents
 * GET /api/admin/farmers/:id/documents
 */
export const getFarmerDocuments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const { data: farmer, error } = await supabase
      .from('farmers')
      .select(`
        id, user_id, farm_name, city, state, pincode,
        latitude, longitude, is_verified, is_active,
        verification_documents, created_at
      `)
      .eq('id', id)
      .single();

    if (error || !farmer) {
      res.status(404).json({ success: false, message: 'Farmer not found' });
      return;
    }

    // Also get the profile info
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, email, username, phone, avatar_url')
      .eq('id', farmer.user_id)
      .single();

    const docs = (farmer.verification_documents || {}) as Record<string, VerificationDoc>;

    res.status(200).json({
      success: true,
      data: {
        farmer: {
          id: farmer.id,
          user_id: farmer.user_id,
          farm_name: farmer.farm_name,
          city: farmer.city,
          state: farmer.state,
          pincode: farmer.pincode,
          latitude: farmer.latitude,
          longitude: farmer.longitude,
          is_verified: farmer.is_verified,
          is_active: farmer.is_active,
          created_at: farmer.created_at,
          profile,
        },
        documents: docs,
        has_location: !!(farmer.latitude && farmer.longitude),
      },
    });
  } catch (error) {
    console.error('Get farmer documents error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch farmer documents' });
  }
};

/**
 * Verify a single document (accept or reject)
 * PUT /api/admin/farmers/:id/documents/:docType/verify
 * Body: { action: 'approve' | 'reject', rejection_reason?: string }
 */
export const verifyDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const docType = req.params.docType as string;
    const { action, rejection_reason } = req.body;

    if (!['aadhar', 'pan', 'photo'].includes(docType)) {
      res.status(400).json({ success: false, message: 'Invalid document type' });
      return;
    }

    if (!action || !['approve', 'reject'].includes(action)) {
      res.status(400).json({ success: false, message: 'Action must be "approve" or "reject"' });
      return;
    }

    if (action === 'reject' && !rejection_reason) {
      res.status(400).json({ success: false, message: 'Rejection reason is required' });
      return;
    }

    const { data: farmer, error } = await supabase
      .from('farmers')
      .select('id, verification_documents, is_verified, latitude, longitude')
      .eq('id', id)
      .single();

    if (error || !farmer) {
      res.status(404).json({ success: false, message: 'Farmer not found' });
      return;
    }

    const docs = (farmer.verification_documents || {}) as Record<string, VerificationDoc>;

    if (!docs[docType]?.url) {
      res.status(400).json({ success: false, message: `${docType} document has not been uploaded` });
      return;
    }

    docs[docType].status = action === 'approve' ? 'approved' : 'rejected';
    docs[docType].reviewed_at = new Date().toISOString();
    docs[docType].reviewed_by = req.user?.id;

    if (action === 'reject') {
      docs[docType].rejection_reason = rejection_reason;
    } else {
      delete docs[docType].rejection_reason;
    }

    // Check if ALL docs are approved AND location is set
    const allApproved = ['aadhar', 'pan', 'photo'].every(
      (t) => docs[t]?.status === 'approved'
    );
    const hasLocation = !!(farmer.latitude && farmer.longitude);

    const updateData: Record<string, unknown> = { verification_documents: docs };
    if (allApproved && hasLocation) {
      updateData.is_verified = true;
    } else {
      updateData.is_verified = false;
    }

    const { data: updatedFarmer, error: updateError } = await supabase
      .from('farmers')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (updateError) {
      console.error('Verify document error:', updateError);
      res.status(500).json({ success: false, message: 'Failed to update document status' });
      return;
    }

    const docLabel = docType.charAt(0).toUpperCase() + docType.slice(1);
    console.log(`✅ Admin ${action}d ${docLabel} for farmer ${id}`);

    res.status(200).json({
      success: true,
      message: `${docLabel} ${action === 'approve' ? 'approved' : 'rejected'}${allApproved ? '. Farmer is now fully verified!' : ''}`,
      data: {
        verification_documents: updatedFarmer.verification_documents,
        is_verified: updatedFarmer.is_verified,
      },
    });
  } catch (error) {
    console.error('Verify document error:', error);
    res.status(500).json({ success: false, message: 'Failed to verify document' });
  }
};

/**
 * Accept all documents at once
 * PUT /api/admin/farmers/:id/documents/accept-all
 */
export const acceptAllDocuments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const { data: farmer, error } = await supabase
      .from('farmers')
      .select('id, verification_documents, latitude, longitude')
      .eq('id', id)
      .single();

    if (error || !farmer) {
      res.status(404).json({ success: false, message: 'Farmer not found' });
      return;
    }

    const docs = (farmer.verification_documents || {}) as Record<string, VerificationDoc>;
    const missingDocs: string[] = [];
    for (const t of ['aadhar', 'pan', 'photo']) {
      if (!docs[t]?.url) missingDocs.push(t);
    }

    if (missingDocs.length > 0) {
      res.status(400).json({
        success: false,
        message: `Cannot accept all: missing ${missingDocs.join(', ')} documents`,
      });
      return;
    }

    const now = new Date().toISOString();
    for (const t of ['aadhar', 'pan', 'photo']) {
      docs[t].status = 'approved';
      docs[t].reviewed_at = now;
      docs[t].reviewed_by = req.user?.id;
      delete docs[t].rejection_reason;
    }

    const hasLocation = !!(farmer.latitude && farmer.longitude);
    const isFullyVerified = hasLocation; // All docs are approved at this point

    const { data: updatedFarmer, error: updateError } = await supabase
      .from('farmers')
      .update({ verification_documents: docs, is_verified: isFullyVerified })
      .eq('id', id)
      .select()
      .single();

    if (updateError) {
      console.error('Accept all docs error:', updateError);
      res.status(500).json({ success: false, message: 'Failed to accept documents' });
      return;
    }

    console.log(`✅ Admin accepted ALL documents for farmer ${id}${hasLocation ? ' — fully verified' : ' — location missing'}`);

    res.status(200).json({
      success: true,
      message: isFullyVerified
        ? 'All documents approved. Farmer is now verified!'
        : 'All documents approved. Farmer still needs to set location to be fully verified.',
      data: {
        verification_documents: updatedFarmer.verification_documents,
        is_verified: isFullyVerified,
      },
    });
  } catch (error) {
    console.error('Accept all docs error:', error);
    res.status(500).json({ success: false, message: 'Failed to accept documents' });
  }
};

/**
 * Reject all documents at once
 * PUT /api/admin/farmers/:id/documents/reject-all
 * Body: { rejection_reason: string }
 */
export const rejectAllDocuments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { rejection_reason } = req.body;

    if (!rejection_reason) {
      res.status(400).json({ success: false, message: 'Rejection reason is required' });
      return;
    }

    const { data: farmer, error } = await supabase
      .from('farmers')
      .select('id, verification_documents')
      .eq('id', id)
      .single();

    if (error || !farmer) {
      res.status(404).json({ success: false, message: 'Farmer not found' });
      return;
    }

    const docs = (farmer.verification_documents || {}) as Record<string, VerificationDoc>;
    const now = new Date().toISOString();
    for (const t of ['aadhar', 'pan', 'photo']) {
      if (docs[t]?.url) {
        docs[t].status = 'rejected';
        docs[t].rejection_reason = rejection_reason;
        docs[t].reviewed_at = now;
        docs[t].reviewed_by = req.user?.id;
      }
    }

    const { data: updatedFarmer, error: updateError } = await supabase
      .from('farmers')
      .update({ verification_documents: docs, is_verified: false })
      .eq('id', id)
      .select()
      .single();

    if (updateError) {
      console.error('Reject all docs error:', updateError);
      res.status(500).json({ success: false, message: 'Failed to reject documents' });
      return;
    }

    console.log(`✅ Admin rejected ALL documents for farmer ${id}`);

    res.status(200).json({
      success: true,
      message: 'All documents rejected. Farmer must re-upload.',
      data: {
        verification_documents: updatedFarmer.verification_documents,
        is_verified: false,
      },
    });
  } catch (error) {
    console.error('Reject all docs error:', error);
    res.status(500).json({ success: false, message: 'Failed to reject documents' });
  }
};
