/**
 * Public Farmers Controller
 * Public endpoints for browsing verified farmers (no auth required)
 */

import { Request, Response } from 'express';
import { supabase } from '../config/supabase.js';

/**
 * Get all verified, active farmers (public listing)
 * GET /api/farmers?page=1&limit=20&search=&city=&is_organic=&sort=rating
 */
export const listFarmers = async (req: Request, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const search = req.query.search as string;
    const city = req.query.city as string;
    const state = req.query.state as string;
    const isOrganic = req.query.is_organic as string;
    const sort = (req.query.sort as string) || 'rating';
    const offset = (page - 1) * limit;

    // Only show verified + active farmers
    let query = supabase
      .from('farmers')
      .select(`
        id, user_id, farm_name, farm_description, farm_address,
        city, state, pincode, latitude, longitude,
        specializations, certifications, years_of_experience,
        is_organic, avg_rating, total_reviews, total_orders,
        is_verified, created_at
      `, { count: 'exact' })
      .eq('is_verified', true)
      .eq('is_active', true);

    if (search) {
      query = query.or(`farm_name.ilike.%${search}%,farm_description.ilike.%${search}%,city.ilike.%${search}%`);
    }

    if (city) {
      query = query.ilike('city', `%${city}%`);
    }

    if (state) {
      query = query.ilike('state', `%${state}%`);
    }

    if (isOrganic === 'true') {
      query = query.eq('is_organic', true);
    }

    // Sorting
    switch (sort) {
      case 'rating':
        query = query.order('avg_rating', { ascending: false });
        break;
      case 'reviews':
        query = query.order('total_reviews', { ascending: false });
        break;
      case 'orders':
        query = query.order('total_orders', { ascending: false });
        break;
      case 'newest':
        query = query.order('created_at', { ascending: false });
        break;
      default:
        query = query.order('avg_rating', { ascending: false });
    }

    query = query.range(offset, offset + limit - 1);

    const { data: farmers, count, error } = await query;

    if (error) {
      console.error('List farmers error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch farmers' });
      return;
    }

    // Hydrate with profile avatar and product count
    let farmersWithDetails = farmers || [];
    if (farmersWithDetails.length > 0) {
      const userIds = farmersWithDetails.map((f: any) => f.user_id);
      const farmerIds = farmersWithDetails.map((f: any) => f.id);

      // Get profile avatars
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, avatar_url')
        .in('id', userIds);

      const avatarMap = new Map((profiles || []).map((p: any) => [p.id, p.avatar_url]));

      // Get product counts per farmer
      const { data: productCounts } = await supabase
        .from('products')
        .select('farmer_id')
        .in('farmer_id', farmerIds)
        .eq('status', 'active');

      const countMap = new Map<string, number>();
      (productCounts || []).forEach((p: any) => {
        countMap.set(p.farmer_id, (countMap.get(p.farmer_id) || 0) + 1);
      });

      farmersWithDetails = farmersWithDetails.map((f: any) => ({
        ...f,
        avatar_url: avatarMap.get(f.user_id) || null,
        product_count: countMap.get(f.id) || 0,
      }));
    }

    res.status(200).json({
      success: true,
      data: {
        farmers: farmersWithDetails,
        pagination: {
          page,
          limit,
          total: count || 0,
          totalPages: Math.ceil((count || 0) / limit),
        },
      },
    });
  } catch (error) {
    console.error('List farmers error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch farmers' });
  }
};

/**
 * Get a single farmer's public profile
 * GET /api/farmers/:id
 */
export const getFarmerById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const { data: farmer, error } = await supabase
      .from('farmers')
      .select(`
        id, user_id, farm_name, farm_description, farm_size, farm_address,
        city, state, pincode, latitude, longitude,
        specializations, certifications, years_of_experience,
        is_organic, avg_rating, total_reviews, total_orders,
        is_verified, created_at
      `)
      .eq('id', id)
      .eq('is_verified', true)
      .eq('is_active', true)
      .single();

    if (error || !farmer) {
      res.status(404).json({ success: false, message: 'Farmer not found' });
      return;
    }

    // Get profile info
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, avatar_url, username')
      .eq('id', farmer.user_id)
      .single();

    // Get active products
    const { data: products } = await supabase
      .from('products')
      .select('id, name, slug, description, price, compare_at_price, unit, stock_quantity, is_in_stock, is_organic, avg_rating, total_reviews, total_sold, status, featured, created_at')
      .eq('farmer_id', farmer.id)
      .eq('status', 'active')
      .order('featured', { ascending: false })
      .order('avg_rating', { ascending: false })
      .limit(50);

    // Get product images
    let productsWithImages = products || [];
    if (productsWithImages.length > 0) {
      const productIds = productsWithImages.map((p: any) => p.id);
      const { data: images } = await supabase
        .from('product_images')
        .select('product_id, image_url, position')
        .in('product_id', productIds)
        .order('position', { ascending: true });

      const imageMap = new Map<string, string>();
      (images || []).forEach((img: any) => {
        if (!imageMap.has(img.product_id)) {
          imageMap.set(img.product_id, img.image_url);
        }
      });

      productsWithImages = productsWithImages.map((p: any) => ({
        ...p,
        image_url: imageMap.get(p.id) || null,
      }));
    }

    res.status(200).json({
      success: true,
      data: {
        farmer: {
          ...farmer,
          avatar_url: profile?.avatar_url || null,
          username: profile?.username || null,
        },
        products: productsWithImages,
      },
    });
  } catch (error) {
    console.error('Get farmer by ID error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch farmer' });
  }
};

export default { listFarmers, getFarmerById };
