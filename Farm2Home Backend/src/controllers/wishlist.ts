/**
 * Wishlist Controller
 * Handles wishlist CRUD operations for authenticated users
 */

import { Response } from 'express';
import { AuthRequest } from '../types/auth.js';
import { supabase } from '../config/supabase.js';

/**
 * Get user's wishlist with product details
 * GET /api/wishlist
 */
export const getWishlist = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;

    const { data, error } = await supabase
      .from('wishlists')
      .select(`
        id,
        product_id,
        created_at,
        products (
          id,
          name,
          slug,
          price,
          unit,
          is_organic,
          is_in_stock,
          status,
          farmer_id,
          farmers (
            id,
            farm_name
          ),
          product_images (
            image_url,
            is_primary
          )
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Wishlist fetch error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch wishlist' });
      return;
    }

    // Transform data to flat items
    const items = (data || [])
      .filter((w: any) => w.products && w.products.status === 'active')
      .map((w: any) => {
        const p = w.products;
        const primaryImg = p.product_images?.find((img: any) => img.is_primary);
        const firstImg = p.product_images?.[0];
        const imageUrl = primaryImg?.image_url || firstImg?.image_url || null;
        const farmer = p.farmers;

        return {
          id: p.id,
          name: p.name,
          price: p.price,
          image: imageUrl || '',
          unit: p.unit,
          farmerId: farmer?.id || p.farmer_id,
          farmerName: farmer?.farm_name || '',
          is_organic: p.is_organic,
          is_in_stock: p.is_in_stock,
          wishlist_id: w.id,
          added_at: w.created_at,
        };
      });

    res.status(200).json({ success: true, items });
  } catch (error: any) {
    console.error('Get wishlist error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Add product to wishlist
 * POST /api/wishlist
 */
export const addToWishlist = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { productId } = req.body;

    if (!productId) {
      res.status(400).json({ success: false, message: 'productId is required' });
      return;
    }

    // Check product exists and is active
    const { data: product, error: productErr } = await supabase
      .from('products')
      .select('id')
      .eq('id', productId)
      .eq('status', 'active')
      .single();

    if (productErr || !product) {
      res.status(404).json({ success: false, message: 'Product not found' });
      return;
    }

    // Upsert (ignore if already exists due to UNIQUE constraint)
    const { data, error } = await supabase
      .from('wishlists')
      .upsert(
        { user_id: userId, product_id: productId },
        { onConflict: 'user_id,product_id' }
      )
      .select('id, product_id, created_at')
      .single();

    if (error) {
      console.error('Add to wishlist error:', error);
      res.status(500).json({ success: false, message: 'Failed to add to wishlist' });
      return;
    }

    res.status(200).json({ success: true, message: 'Added to wishlist', item: data });
  } catch (error: any) {
    console.error('Add to wishlist error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Remove product from wishlist
 * DELETE /api/wishlist/:productId
 */
export const removeFromWishlist = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const productId = req.params.productId as string;

    const { error } = await supabase
      .from('wishlists')
      .delete()
      .eq('user_id', userId)
      .eq('product_id', productId);

    if (error) {
      console.error('Remove from wishlist error:', error);
      res.status(500).json({ success: false, message: 'Failed to remove from wishlist' });
      return;
    }

    res.status(200).json({ success: true, message: 'Removed from wishlist' });
  } catch (error: any) {
    console.error('Remove from wishlist error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Check if products are in wishlist (bulk check)
 * POST /api/wishlist/check
 */
export const checkWishlist = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { productIds } = req.body;

    if (!Array.isArray(productIds) || productIds.length === 0) {
      res.status(200).json({ success: true, wishlistedIds: [] });
      return;
    }

    const { data, error } = await supabase
      .from('wishlists')
      .select('product_id')
      .eq('user_id', userId)
      .in('product_id', productIds);

    if (error) {
      console.error('Check wishlist error:', error);
      res.status(500).json({ success: false, message: 'Failed to check wishlist' });
      return;
    }

    const wishlistedIds = (data || []).map((w: any) => w.product_id);
    res.status(200).json({ success: true, wishlistedIds });
  } catch (error: any) {
    console.error('Check wishlist error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

export {
  getWishlist as getWishlistHandler,
  addToWishlist as addToWishlistHandler,
  removeFromWishlist as removeFromWishlistHandler,
  checkWishlist as checkWishlistHandler,
};
