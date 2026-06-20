/**
 * Public Farmers Service
 * API functions for browsing public farmer listings
 */

import api, { getErrorMessage } from '../lib/api';

// ============================================
// TYPES
// ============================================

export interface PublicFarmer {
  id: string;
  user_id: string;
  farm_name: string;
  farm_description: string | null;
  farm_address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  latitude: number | null;
  longitude: number | null;
  specializations: string[] | null;
  certifications: string[] | null;
  years_of_experience: number | null;
  is_organic: boolean;
  avg_rating: number;
  total_reviews: number;
  total_orders: number;
  is_verified: boolean;
  created_at: string;
  avatar_url: string | null;
  product_count: number;
}

export interface FarmerProduct {
  id: string;
  name: string;
  slug: string | null;
  description: string | null;
  price: number;
  compare_at_price: number | null;
  unit: string;
  stock_quantity: number;
  is_in_stock: boolean;
  is_organic: boolean;
  avg_rating: number;
  total_reviews: number;
  total_sold: number;
  status: string;
  featured: boolean;
  created_at: string;
  image_url: string | null;
}

export interface FarmerDetail extends PublicFarmer {
  farm_size: string | null;
  username: string | null;
}

export interface FarmerListParams {
  page?: number;
  limit?: number;
  search?: string;
  city?: string;
  state?: string;
  is_organic?: boolean;
  sort?: 'rating' | 'reviews' | 'orders' | 'newest';
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// ============================================
// API FUNCTIONS
// ============================================

/**
 * Get list of public (verified + active) farmers
 */
export const getPublicFarmers = async (params?: FarmerListParams): Promise<{
  farmers: PublicFarmer[];
  pagination: PaginationInfo;
}> => {
  try {
    const queryParams: Record<string, string> = {};
    if (params?.page) queryParams.page = String(params.page);
    if (params?.limit) queryParams.limit = String(params.limit);
    if (params?.search) queryParams.search = params.search;
    if (params?.city) queryParams.city = params.city;
    if (params?.state) queryParams.state = params.state;
    if (params?.is_organic) queryParams.is_organic = 'true';
    if (params?.sort) queryParams.sort = params.sort;

    const response = await api.get('/api/farmers', { params: queryParams });
    return response.data.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Get single farmer public profile with their products
 */
export const getPublicFarmerById = async (id: string): Promise<{
  farmer: FarmerDetail;
  products: FarmerProduct[];
}> => {
  try {
    const response = await api.get(`/api/farmers/${id}`);
    return response.data.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};
