/**
 * Cart Service
 * API calls for shopping cart management
 */

import api from '@/lib/api';

export interface CartItemAPI {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
  unit: string;
  farmerId: string;
  farmerName: string;
  is_organic?: boolean;
  is_in_stock?: boolean;
  stock_quantity?: number;
}

interface CartResponse {
  success: boolean;
  items: CartItemAPI[];
}

/**
 * Get the user's cart
 */
export const getCartAPI = async (): Promise<CartItemAPI[]> => {
  const { data } = await api.get<CartResponse>('/api/cart');
  return data.items;
};

/**
 * Add a product to cart (or increment)
 */
export const addToCartAPI = async (productId: string, quantity: number = 1): Promise<void> => {
  await api.post('/api/cart', { productId, quantity });
};

/**
 * Update cart item quantity
 */
export const updateCartItemAPI = async (productId: string, quantity: number): Promise<void> => {
  await api.put(`/api/cart/${productId}`, { quantity });
};

/**
 * Remove a product from cart
 */
export const removeFromCartAPI = async (productId: string): Promise<void> => {
  await api.delete(`/api/cart/${productId}`);
};

/**
 * Clear entire cart
 */
export const clearCartAPI = async (): Promise<void> => {
  await api.delete('/api/cart');
};

/**
 * Sync local cart items to server (merge on login)
 */
export const syncCartAPI = async (items: { productId: string; quantity: number }[]): Promise<void> => {
  await api.post('/api/cart/sync', { items });
};
