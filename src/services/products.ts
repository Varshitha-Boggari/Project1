/**
 * Public Products Service
 * API calls for browsing products (no auth required)
 */

import api, { getErrorMessage } from '@/lib/api';

// ============================================
// TYPES
// ============================================

export interface PublicProduct {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  price: number;
  unit: string;
  is_organic: boolean;
  avg_rating: number;
  total_reviews: number;
  total_sold: number;
  status: string;
  category_id?: string | null;
  farmer_id: string;
  nutritional_info?: string | null;
  stock_quantity: number;
  is_in_stock: boolean;
  product_images?: PublicProductImage[];
  farmers?: PublicFarmerInfo;
  category_name?: string | null;
  // full detail fields
  compare_at_price?: number | null;
  min_order_quantity?: number;
  max_order_quantity?: number | null;
  tags?: string[];
  harvest_date?: string | null;
}

export interface PublicProductImage {
  id: string;
  image_url: string;
  alt_text?: string;
  is_primary: boolean;
  position: number;
}

export interface PublicFarmerInfo {
  id: string;
  farm_name: string;
  city: string;
  state: string;
  is_organic: boolean;
  avg_rating: number;
  total_reviews: number;
  is_verified: boolean;
  farm_description?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
  icon?: string;
}

export interface ProductsListResponse {
  success: boolean;
  products: PublicProduct[];
  categories: ProductCategory[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ProductDetailResponse {
  success: boolean;
  product: PublicProduct;
}

// ============================================
// API CALLS
// ============================================

/**
 * List products with filters, search, sort, pagination
 */
export const getProducts = async (params?: {
  search?: string;
  category?: string;
  organic?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
  min_price?: number;
  max_price?: number;
}): Promise<ProductsListResponse> => {
  try {
    const queryParams = new URLSearchParams();
    if (params?.search) queryParams.set('search', params.search);
    if (params?.category) queryParams.set('category', params.category);
    if (params?.organic) queryParams.set('organic', 'true');
    if (params?.sort) queryParams.set('sort', params.sort);
    if (params?.page) queryParams.set('page', String(params.page));
    if (params?.limit) queryParams.set('limit', String(params.limit));
    if (params?.min_price !== undefined) queryParams.set('min_price', String(params.min_price));
    if (params?.max_price !== undefined) queryParams.set('max_price', String(params.max_price));

    const response = await api.get(`/api/products?${queryParams.toString()}`);
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Get single product by ID or slug
 */
export const getProductById = async (idOrSlug: string): Promise<ProductDetailResponse> => {
  try {
    const response = await api.get(`/api/products/${idOrSlug}`);
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Get the primary image URL for a product, or a fallback
 */
export const getPrimaryImageUrl = (product: PublicProduct): string | null => {
  const images = product.product_images || [];
  const primary = images.find(img => img.is_primary) || images[0];
  return primary?.image_url || null;
};
