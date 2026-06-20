/**
 * Farmer Service
 * API calls for farmer onboarding, dashboard, products, and orders
 */

import api, { ApiResponse, getErrorMessage } from '@/lib/api';

// ============================================
// TYPES
// ============================================

export interface FarmerProfile {
  id: string;
  user_id: string;
  farm_name: string;
  farm_description?: string | null;
  farm_size?: string | null;
  farm_address?: string | null;
  city: string;
  state: string;
  pincode: string;
  latitude?: number | null;
  longitude?: number | null;
  specializations: string[];
  certifications: string[];
  years_of_experience?: number | null;
  is_organic: boolean;
  upi_id?: string | null;
  avg_rating: number;
  total_reviews: number;
  total_orders: number;
  is_verified: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface FarmerOnboardingData {
  farm_name: string;
  farm_description?: string;
  farm_size?: string;
  farm_address?: string;
  city: string;
  state: string;
  pincode: string;
  latitude?: number;
  longitude?: number;
  specializations?: string[];
  certifications?: string[];
  years_of_experience?: number;
  is_organic?: boolean;
  upi_id?: string;
}

export interface Product {
  id: string;
  farmer_id: string;
  category_id?: string | null;
  name: string;
  slug: string;
  description?: string | null;
  price: number;
  compare_at_price?: number | null;
  unit: string;
  min_order_quantity: number;
  max_order_quantity?: number | null;
  stock_quantity: number;
  is_in_stock: boolean;
  is_organic: boolean;
  harvest_date?: string | null;
  nutritional_info?: string | null;
  tags: string[];
  avg_rating: number;
  total_reviews: number;
  total_sold: number;
  status: 'active' | 'inactive' | 'out_of_stock';
  featured: boolean;
  created_at: string;
  updated_at: string;
  product_images?: ProductImage[];
}

export interface ProductImage {
  id: string;
  image_url: string;
  alt_text?: string;
  is_primary: boolean;
  position: number;
}

export interface ProductInput {
  category_id?: string | null;
  name: string;
  description?: string;
  price: number;
  compare_at_price?: number | null;
  unit?: string;
  min_order_quantity?: number;
  max_order_quantity?: number | null;
  stock_quantity?: number;
  is_organic?: boolean;
  harvest_date?: string | null;
  nutritional_info?: string | null;
  tags?: string[];
  status?: 'active' | 'inactive' | 'out_of_stock';
}

export interface FarmerOrder {
  id: string;
  order_number: string;
  customer_id: string;
  farmer_id: string;
  status: string;
  subtotal: number;
  delivery_fee: number;
  total_amount: number;
  payment_status: string;
  created_at: string;
  order_items?: OrderItem[];
}

export interface OrderItem {
  id: string;
  product_name: string;
  product_image?: string;
  quantity: number;
  unit: string;
  unit_price: number;
  total_price: number;
}

export interface DashboardStats {
  totalProducts: number;
  activeProducts: number;
  outOfStockProducts: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  totalRevenue: number;
  avgRating: number;
  totalReviews: number;
}

export interface DashboardData {
  farmer: FarmerProfile;
  stats: DashboardStats;
  recentOrders: FarmerOrder[];
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// ============================================
// ONBOARDING
// ============================================

/**
 * Complete farmer onboarding
 */
export const onboardFarmer = async (data: FarmerOnboardingData): Promise<ApiResponse<{ farmer: FarmerProfile }>> => {
  try {
    const response = await api.post('/api/farmer/onboard', data);
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

// ============================================
// FARMER PROFILE
// ============================================

/**
 * Get farmer profile
 */
export const getFarmerProfile = async (): Promise<ApiResponse<{ farmer: FarmerProfile }>> => {
  try {
    const response = await api.get('/api/farmer/profile');
    return {
      ...response.data,
      data: response.data.farmer ? { farmer: response.data.farmer } : undefined,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Update farmer profile
 */
export const updateFarmerProfile = async (data: Partial<FarmerOnboardingData>): Promise<ApiResponse<{ farmer: FarmerProfile }>> => {
  try {
    const response = await api.put('/api/farmer/profile', data);
    return {
      ...response.data,
      data: response.data.farmer ? { farmer: response.data.farmer } : undefined,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

// ============================================
// DASHBOARD
// ============================================

/**
 * Get farmer dashboard data
 */
export const getDashboard = async (): Promise<ApiResponse<DashboardData>> => {
  try {
    const response = await api.get('/api/farmer/dashboard');
    return {
      ...response.data,
      data: response.data.dashboard || undefined,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

// ============================================
// PRODUCTS
// ============================================

/**
 * Get farmer's products
 */
export const getProducts = async (
  page = 1, 
  limit = 20, 
  status?: string
): Promise<ApiResponse<{ products: Product[]; pagination: Pagination }>> => {
  try {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (status) params.append('status', status);
    
    const response = await api.get(`/api/farmer/products?${params}`);
    return {
      ...response.data,
      data: {
        products: response.data.products || [],
        pagination: response.data.pagination,
      },
    };
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Get a single product
 */
export const getProductById = async (id: string): Promise<ApiResponse<{ product: Product }>> => {
  try {
    const response = await api.get(`/api/farmer/products/${id}`);
    return {
      ...response.data,
      data: response.data.product ? { product: response.data.product } : undefined,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Create a product
 */
export const createProduct = async (data: ProductInput): Promise<ApiResponse<{ product: Product }>> => {
  try {
    const response = await api.post('/api/farmer/products', data);
    return {
      ...response.data,
      data: response.data.product ? { product: response.data.product } : undefined,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Update a product
 */
export const updateProduct = async (id: string, data: Partial<ProductInput>): Promise<ApiResponse<{ product: Product }>> => {
  try {
    const response = await api.put(`/api/farmer/products/${id}`, data);
    return {
      ...response.data,
      data: response.data.product ? { product: response.data.product } : undefined,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Delete a product
 */
export const deleteProduct = async (id: string): Promise<ApiResponse> => {
  try {
    const response = await api.delete(`/api/farmer/products/${id}`);
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Upload product images (base64)
 */
export const uploadProductImages = async (
  productId: string,
  images: { data: string; is_primary?: boolean }[]
): Promise<ApiResponse<{ images: ProductImage[] }>> => {
  try {
    const response = await api.post(`/api/farmer/products/${productId}/images`, { images });
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Set primary image for a product
 */
export const setProductPrimaryImage = async (productId: string, imageId: string): Promise<ApiResponse> => {
  try {
    const response = await api.patch(`/api/farmer/products/${productId}/images/${imageId}/primary`);
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Delete a product image
 */
export const deleteProductImage = async (productId: string, imageId: string): Promise<ApiResponse> => {
  try {
    const response = await api.delete(`/api/farmer/products/${productId}/images/${imageId}`);
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

// ============================================
// CATEGORIES
// ============================================

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon?: string;
  display_order: number;
}

/**
 * Get active categories
 */
export const getCategories = async (): Promise<Category[]> => {
  try {
    const response = await api.get('/api/farmer/categories');
    return response.data.categories || [];
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

// ============================================
// ORDERS
// ============================================

/**
 * Get farmer's orders
 */
export const getOrders = async (
  page = 1, 
  limit = 20, 
  status?: string
): Promise<ApiResponse<{ orders: FarmerOrder[]; pagination: Pagination }>> => {
  try {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (status) params.append('status', status);
    
    const response = await api.get(`/api/farmer/orders?${params}`);
    return {
      ...response.data,
      data: {
        orders: response.data.orders || [],
        pagination: response.data.pagination,
      },
    };
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Update order status
 */
export const updateOrderStatus = async (
  orderId: string, 
  status: string, 
  reason?: string
): Promise<ApiResponse> => {
  try {
    const response = await api.put(`/api/farmer/orders/${orderId}/status`, { status, reason });
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

// ============================================
// DOCUMENT VERIFICATION
// ============================================

export interface VerificationDoc {
  url: string;
  status: 'pending' | 'approved' | 'rejected';
  rejection_reason?: string;
  uploaded_at: string;
  reviewed_at?: string;
}

export interface VerificationDocuments {
  aadhar?: VerificationDoc;
  pan?: VerificationDoc;
  photo?: VerificationDoc;
}

export interface DocumentsResponse {
  verification_documents: VerificationDocuments;
  location: {
    latitude: number | null;
    longitude: number | null;
    is_set: boolean;
  };
  verification_status: 'incomplete' | 'pending' | 'approved' | 'rejected';
  is_verified: boolean;
  checks: {
    aadhar: boolean;
    pan: boolean;
    photo: boolean;
    location: boolean;
  };
}

/**
 * Get farmer's verification documents and status
 */
export const getDocuments = async (): Promise<DocumentsResponse> => {
  try {
    const response = await api.get('/api/farmer/documents');
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Upload a verification document (Aadhar, PAN card via file upload)
 */
export const uploadDocument = async (file: File, docType: 'aadhar' | 'pan' | 'photo'): Promise<ApiResponse> => {
  try {
    const formData = new FormData();
    formData.append('document', file);
    formData.append('doc_type', docType);
    const response = await api.post('/api/farmer/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Upload a live camera photo as base64
 */
export const uploadCameraPhoto = async (base64Data: string): Promise<ApiResponse> => {
  try {
    const response = await api.post('/api/farmer/documents/upload', {
      doc_type: 'photo',
      image_data: base64Data,
    });
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Remove a verification document
 */
export const removeDocument = async (docType: 'aadhar' | 'pan' | 'photo'): Promise<ApiResponse> => {
  try {
    const response = await api.delete(`/api/farmer/documents/${docType}`);
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Update farmer location
 */
export const updateFarmerLocation = async (latitude: number, longitude: number): Promise<ApiResponse> => {
  try {
    const response = await api.put('/api/farmer/documents/location', { latitude, longitude });
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

/**
 * Submit all documents for verification
 */
export const submitDocumentsForVerification = async (): Promise<ApiResponse> => {
  try {
    const response = await api.post('/api/farmer/documents/submit');
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};
