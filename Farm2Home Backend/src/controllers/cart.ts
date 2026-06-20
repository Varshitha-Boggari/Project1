/**
 * Cart Controller
 * Handles shopping cart CRUD for authenticated users
 */

import { Response } from 'express';
import { AuthRequest } from '../types/auth.js';
import { supabase } from '../config/supabase.js';

/**
 * Get user's cart with product details
 * GET /api/cart
 */
export const getCart = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;

    const { data, error } = await supabase
      .from('cart_items')
      .select(`
        id,
        product_id,
        quantity,
        created_at,
        products (
          id,
          name,
          slug,
          price,
          unit,
          is_organic,
          is_in_stock,
          stock_quantity,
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
      console.error('Cart fetch error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch cart' });
      return;
    }

    // Transform to flat items, filter out deleted/inactive products
    const items = (data || [])
      .filter((c: any) => c.products && c.products.status === 'active')
      .map((c: any) => {
        const p = c.products;
        const primaryImg = p.product_images?.find((img: any) => img.is_primary);
        const firstImg = p.product_images?.[0];
        const imageUrl = primaryImg?.image_url || firstImg?.image_url || null;
        const farmer = p.farmers;

        return {
          id: p.id,
          name: p.name,
          price: p.price,
          quantity: c.quantity,
          image: imageUrl || '',
          unit: p.unit,
          farmerId: farmer?.id || p.farmer_id,
          farmerName: farmer?.farm_name || '',
          is_organic: p.is_organic,
          is_in_stock: p.is_in_stock,
          stock_quantity: p.stock_quantity,
        };
      });

    res.status(200).json({ success: true, items });
  } catch (error: any) {
    console.error('Get cart error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Add product to cart (or increment quantity)
 * POST /api/cart
 * Body: { productId, quantity? }
 */
export const addToCart = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { productId, quantity = 1 } = req.body;

    if (!productId) {
      res.status(400).json({ success: false, message: 'productId is required' });
      return;
    }

    // Check product exists and is active + in stock
    const { data: product, error: productErr } = await supabase
      .from('products')
      .select('id, stock_quantity, is_in_stock, status')
      .eq('id', productId)
      .eq('status', 'active')
      .single();

    if (productErr || !product) {
      res.status(404).json({ success: false, message: 'Product not found' });
      return;
    }

    if (!product.is_in_stock) {
      res.status(400).json({ success: false, message: 'Product is out of stock' });
      return;
    }

    // Check if item already in cart
    const { data: existing } = await supabase
      .from('cart_items')
      .select('id, quantity')
      .eq('user_id', userId)
      .eq('product_id', productId)
      .maybeSingle();

    if (existing) {
      // Update quantity
      const newQty = existing.quantity + quantity;
      const { error: updateErr } = await supabase
        .from('cart_items')
        .update({ quantity: newQty })
        .eq('id', existing.id);

      if (updateErr) {
        console.error('Cart update error:', updateErr);
        res.status(500).json({ success: false, message: 'Failed to update cart' });
        return;
      }

      res.status(200).json({ success: true, message: 'Cart updated', quantity: newQty });
    } else {
      // Insert new item
      const { error: insertErr } = await supabase
        .from('cart_items')
        .insert({ user_id: userId, product_id: productId, quantity });

      if (insertErr) {
        console.error('Cart insert error:', insertErr);
        res.status(500).json({ success: false, message: 'Failed to add to cart' });
        return;
      }

      res.status(201).json({ success: true, message: 'Added to cart' });
    }
  } catch (error: any) {
    console.error('Add to cart error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Update cart item quantity
 * PUT /api/cart/:productId
 * Body: { quantity }
 */
export const updateCartItem = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const productId = req.params.productId as string;
    const { quantity } = req.body;

    if (typeof quantity !== 'number' || quantity < 0) {
      res.status(400).json({ success: false, message: 'Valid quantity is required' });
      return;
    }

    // If quantity is 0, remove the item
    if (quantity === 0) {
      const { error } = await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', userId)
        .eq('product_id', productId);

      if (error) {
        console.error('Cart delete error:', error);
        res.status(500).json({ success: false, message: 'Failed to remove from cart' });
        return;
      }

      res.status(200).json({ success: true, message: 'Removed from cart' });
      return;
    }

    const { error } = await supabase
      .from('cart_items')
      .update({ quantity })
      .eq('user_id', userId)
      .eq('product_id', productId);

    if (error) {
      console.error('Cart update error:', error);
      res.status(500).json({ success: false, message: 'Failed to update cart' });
      return;
    }

    res.status(200).json({ success: true, message: 'Cart updated', quantity });
  } catch (error: any) {
    console.error('Update cart error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Remove product from cart
 * DELETE /api/cart/:productId
 */
export const removeFromCart = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const productId = req.params.productId as string;

    const { error } = await supabase
      .from('cart_items')
      .delete()
      .eq('user_id', userId)
      .eq('product_id', productId);

    if (error) {
      console.error('Cart remove error:', error);
      res.status(500).json({ success: false, message: 'Failed to remove from cart' });
      return;
    }

    res.status(200).json({ success: true, message: 'Removed from cart' });
  } catch (error: any) {
    console.error('Remove from cart error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Clear entire cart
 * DELETE /api/cart
 */
export const clearCart = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;

    const { error } = await supabase
      .from('cart_items')
      .delete()
      .eq('user_id', userId);

    if (error) {
      console.error('Cart clear error:', error);
      res.status(500).json({ success: false, message: 'Failed to clear cart' });
      return;
    }

    res.status(200).json({ success: true, message: 'Cart cleared' });
  } catch (error: any) {
    console.error('Clear cart error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Sync local cart to server (merge on login)
 * POST /api/cart/sync
 * Body: { items: [{ productId, quantity }] }
 */
export const syncCart = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { items } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      res.status(200).json({ success: true, message: 'Nothing to sync' });
      return;
    }

    for (const item of items) {
      if (!item.productId || !item.quantity || item.quantity < 1) continue;

      // Check if already in cart
      const { data: existing } = await supabase
        .from('cart_items')
        .select('id, quantity')
        .eq('user_id', userId)
        .eq('product_id', item.productId)
        .maybeSingle();

      if (existing) {
        // Keep the higher quantity
        const newQty = Math.max(existing.quantity, item.quantity);
        if (newQty !== existing.quantity) {
          await supabase
            .from('cart_items')
            .update({ quantity: newQty })
            .eq('id', existing.id);
        }
      } else {
        await supabase
          .from('cart_items')
          .insert({ user_id: userId, product_id: item.productId, quantity: item.quantity })
          .select()
          .maybeSingle();
      }
    }

    res.status(200).json({ success: true, message: 'Cart synced' });
  } catch (error: any) {
    console.error('Sync cart error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};
