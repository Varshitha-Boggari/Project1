/**
 * Wishlist Service
 * API calls for wishlist management
 */

import api from '@/lib/api';

export interface WishlistItem {
  id: string;
  name: string;
  price: number;
  image: string;
  unit: string;
  farmerId: string;
  farmerName: string;
  is_organic?: boolean;
  is_in_stock?: boolean;
  wishlist_id?: string;
  added_at?: string;
}

interface WishlistResponse {
  success: boolean;
  items: WishlistItem[];
}

interface AddWishlistResponse {
  success: boolean;
  message: string;
  item: { id: string; product_id: string; created_at: string };
}

interface CheckWishlistResponse {
  success: boolean;
  wishlistedIds: string[];
}

/**
 * Get the user's full wishlist
 */
export const getWishlist = async (): Promise<WishlistItem[]> => {
  const { data } = await api.get<WishlistResponse>('/api/wishlist');
  return data.items;
};

/**
 * Add a product to the wishlist
 */
export const addToWishlistAPI = async (productId: string): Promise<void> => {
  await api.post<AddWishlistResponse>('/api/wishlist', { productId });
};

/**
 * Remove a product from the wishlist
 */
export const removeFromWishlistAPI = async (productId: string): Promise<void> => {
  await api.delete(`/api/wishlist/${productId}`);
};

/**
 * Bulk check which product IDs are in the user's wishlist
 */
export const checkWishlistAPI = async (productIds: string[]): Promise<string[]> => {
  const { data } = await api.post<CheckWishlistResponse>('/api/wishlist/check', { productIds });
  return data.wishlistedIds;
};
