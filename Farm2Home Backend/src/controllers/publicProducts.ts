/**
 * Public Products Controller
 * No auth required — public-facing product endpoints
 */

import { Request, Response } from 'express';
import { supabase } from '../config/supabase.js';

/**
 * List products with search, filter, sort, pagination
 * GET /api/products
 * Query: ?search=&category=&organic=true&sort=popular&page=1&limit=20&min_price=&max_price=
 */
export const listProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      search = '',
      category = '',
      organic,
      sort = 'popular',
      page = '1',
      limit = '20',
      min_price,
      max_price,
    } = req.query;

    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string) || 20));
    const offset = (pageNum - 1) * limitNum;

    let query = supabase
      .from('products')
      .select(`
        id, name, slug, description, price, unit, is_organic,
        avg_rating, total_reviews, total_sold, status, category_id,
        farmer_id, nutritional_info, stock_quantity, is_in_stock,
        product_images(id, image_url, is_primary, position),
        farmers!inner(id, farm_name, city, state, is_verified, is_active)
      `, { count: 'exact' })
      .eq('status', 'active')
      .eq('farmers.is_active', true)
      .eq('farmers.is_verified', true);

    // Search
    if (search) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);
    }

    // Category filter
    if (category) {
      // Look up category by slug or id
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(category as string);
      let catQuery = supabase.from('categories').select('id');
      if (isUUID) {
        catQuery = catQuery.or(`slug.eq.${category},id.eq.${category}`);
      } else {
        catQuery = catQuery.eq('slug', category);
      }
      const { data: cat } = await catQuery.single();
      if (cat) {
        query = query.eq('category_id', cat.id);
      }
    }

    // Organic filter
    if (organic === 'true') {
      query = query.eq('is_organic', true);
    }

    // Price range
    if (min_price) {
      query = query.gte('price', parseFloat(min_price as string));
    }
    if (max_price) {
      query = query.lte('price', parseFloat(max_price as string));
    }

    // Sort
    switch (sort) {
      case 'price-low':
        query = query.order('price', { ascending: true });
        break;
      case 'price-high':
        query = query.order('price', { ascending: false });
        break;
      case 'rating':
        query = query.order('avg_rating', { ascending: false });
        break;
      case 'newest':
        query = query.order('created_at', { ascending: false });
        break;
      case 'popular':
      default:
        query = query.order('total_sold', { ascending: false });
        break;
    }

    query = query.range(offset, offset + limitNum - 1);

    const { data: products, error, count } = await query;

    if (error) {
      console.error('List Products Error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch products' });
      return;
    }

    // Also fetch categories for the filter tabs
    const { data: categories } = await supabase
      .from('categories')
      .select('id, name, slug, icon')
      .eq('is_active', true)
      .order('display_order', { ascending: true });

    res.status(200).json({
      success: true,
      products: products || [],
      categories: categories || [],
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limitNum),
      },
    });
  } catch (error) {
    console.error('List Products Error:', error);
    res.status(500).json({ success: false, message: 'An error occurred' });
  }
};

/**
 * Get single product by ID or slug
 * GET /api/products/:idOrSlug
 */
export const getProductById = async (req: Request, res: Response): Promise<void> => {
  try {
    const idOrSlug = req.params.idOrSlug as string;

    // Try by ID first, then by slug
    let query = supabase
      .from('products')
      .select(`
        *,
        product_images(id, image_url, alt_text, is_primary, position),
        farmers!inner(id, farm_name, farm_description, city, state, pincode,
          is_organic, avg_rating, total_reviews, is_verified, is_active,
          latitude, longitude)
      `)
      .eq('status', 'active');

    // Check if it's a UUID
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug);
    if (isUUID) {
      query = query.eq('id', idOrSlug);
    } else {
      query = query.eq('slug', idOrSlug);
    }

    const { data: product, error } = await query.single();

    if (error || !product) {
      res.status(404).json({ success: false, message: 'Product not found' });
      return;
    }

    // Get category name
    let categoryName = null;
    if (product.category_id) {
      const { data: cat } = await supabase
        .from('categories')
        .select('name, slug')
        .eq('id', product.category_id)
        .single();
      categoryName = cat?.name || null;
    }

    res.status(200).json({
      success: true,
      product: {
        ...product,
        category_name: categoryName,
      },
    });
  } catch (error) {
    console.error('Get Product Error:', error);
    res.status(500).json({ success: false, message: 'An error occurred' });
  }
};

export default {
  listProducts,
  getProductById,
};
