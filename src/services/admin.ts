/**
 * Admin Service
 * API functions for admin panel operations
 */

import api, { ApiResponse } from '@/lib/api';

// ============================================
// TYPES
// ============================================

export interface AdminDashboardStats {
  stats: {
    users: { total: number; customers: number; farmers: number; admins: number };
    farmers: { total: number; verified: number; pending: number };
    products: { total: number; active: number; pending: number; featured: number };
    orders: { total: number; pending: number; delivered: number; cancelled: number };
    revenue: { total: number };
    categories: { total: number };
  };
  recentUsers: AdminUser[];
  recentOrders: AdminOrder[];
}

export interface AdminUser {
  id: string;
  email: string;
  username?: string;
  phone?: string;
  avatar_url?: string;
  role: 'customer' | 'farmer' | 'admin';
  is_verified: boolean;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
  last_login_at?: string;
}

export interface AdminFarmer {
  id: string;
  user_id: string;
  farm_name: string;
  farm_description?: string;
  farm_size?: string;
  farm_address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  specializations?: string[];
  certifications?: string[];
  years_of_experience?: number;
  is_organic: boolean;
  avg_rating: number;
  total_reviews: number;
  total_orders: number;
  is_verified: boolean;
  is_active: boolean;
  created_at: string;
  profile?: {
    email: string;
    username?: string;
    phone?: string;
    avatar_url?: string;
    is_active: boolean;
  };
}

export interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  description?: string;
  price: number;
  compare_at_price?: number;
  unit: string;
  stock_quantity: number;
  is_in_stock: boolean;
  is_organic: boolean;
  status: 'active' | 'inactive' | 'out_of_stock' | 'pending';
  featured: boolean;
  avg_rating: number;
  total_reviews: number;
  total_sold: number;
  created_at: string;
  farmer?: { id: string; farm_name: string; user_id: string };
  category?: { id: string; name: string };
  images?: { id: string; image_url: string; is_primary: boolean; position: number }[];
}

export interface AdminOrder {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  payment_method?: string;
  subtotal: number;
  delivery_fee: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  delivery_date?: string;
  delivery_slot?: string;
  notes?: string;
  created_at: string;
  customer?: { id: string; email: string; username?: string; phone?: string; avatar_url?: string };
  farmer?: { id: string; farm_name: string; user_id: string };
  items?: {
    id: string;
    product_name: string;
    product_image?: string;
    quantity: number;
    unit: string;
    unit_price: number;
    total_price: number;
  }[];
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image_url?: string;
  icon?: string;
  parent_id?: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ============================================
// DASHBOARD
// ============================================

export const getAdminDashboard = async (): Promise<AdminDashboardStats> => {
  const response = await api.get<ApiResponse<AdminDashboardStats>>('/api/admin/dashboard');
  return response.data.data!;
};

// ============================================
// USER MANAGEMENT
// ============================================

export const getUsers = async (params?: {
  page?: number;
  limit?: number;
  role?: string;
  is_active?: string;
  search?: string;
}): Promise<{ users: AdminUser[]; pagination: PaginatedResponse<AdminUser>['pagination'] }> => {
  const response = await api.get<ApiResponse<{ users: AdminUser[]; pagination: PaginatedResponse<AdminUser>['pagination'] }>>('/api/admin/users', { params });
  return response.data.data!;
};

export const getUserById = async (id: string): Promise<{ user: AdminUser; farmer?: AdminFarmer }> => {
  const response = await api.get<ApiResponse<{ user: AdminUser; farmer?: AdminFarmer }>>(`/api/admin/users/${id}`);
  return response.data.data!;
};

export const updateUserRole = async (id: string, role: string): Promise<{ user: AdminUser }> => {
  const response = await api.put<ApiResponse<{ user: AdminUser }>>(`/api/admin/users/${id}/role`, { role });
  return response.data.data!;
};

export const updateUserStatus = async (id: string, is_active: boolean): Promise<{ user: AdminUser }> => {
  const response = await api.put<ApiResponse<{ user: AdminUser }>>(`/api/admin/users/${id}/status`, { is_active });
  return response.data.data!;
};

// ============================================
// FARMER MANAGEMENT
// ============================================

export const getFarmers = async (params?: {
  page?: number;
  limit?: number;
  is_verified?: string;
  is_active?: string;
  search?: string;
}): Promise<{ farmers: AdminFarmer[]; pagination: PaginatedResponse<AdminFarmer>['pagination'] }> => {
  const response = await api.get<ApiResponse<{ farmers: AdminFarmer[]; pagination: PaginatedResponse<AdminFarmer>['pagination'] }>>('/api/admin/farmers', { params });
  return response.data.data!;
};

export const updateFarmerVerification = async (id: string, is_verified: boolean): Promise<{ farmer: AdminFarmer }> => {
  const response = await api.put<ApiResponse<{ farmer: AdminFarmer }>>(`/api/admin/farmers/${id}/verify`, { is_verified });
  return response.data.data!;
};

export const updateFarmerStatus = async (id: string, is_active: boolean): Promise<{ farmer: AdminFarmer }> => {
  const response = await api.put<ApiResponse<{ farmer: AdminFarmer }>>(`/api/admin/farmers/${id}/status`, { is_active });
  return response.data.data!;
};

// ============================================
// PRODUCT MANAGEMENT
// ============================================

export const getAdminProducts = async (params?: {
  page?: number;
  limit?: number;
  status?: string;
  featured?: string;
  farmer_id?: string;
  search?: string;
}): Promise<{ products: AdminProduct[]; pagination: PaginatedResponse<AdminProduct>['pagination'] }> => {
  const response = await api.get<ApiResponse<{ products: AdminProduct[]; pagination: PaginatedResponse<AdminProduct>['pagination'] }>>('/api/admin/products', { params });
  return response.data.data!;
};

export const updateProductStatus = async (id: string, status: string): Promise<{ product: AdminProduct }> => {
  const response = await api.put<ApiResponse<{ product: AdminProduct }>>(`/api/admin/products/${id}/status`, { status });
  return response.data.data!;
};

export const updateProductFeatured = async (id: string, featured: boolean): Promise<{ product: AdminProduct }> => {
  const response = await api.put<ApiResponse<{ product: AdminProduct }>>(`/api/admin/products/${id}/featured`, { featured });
  return response.data.data!;
};

export const deleteAdminProduct = async (id: string): Promise<void> => {
  await api.delete(`/api/admin/products/${id}`);
};

// ============================================
// ORDER MANAGEMENT
// ============================================

export const getAdminOrders = async (params?: {
  page?: number;
  limit?: number;
  status?: string;
  payment_status?: string;
  search?: string;
}): Promise<{ orders: AdminOrder[]; pagination: PaginatedResponse<AdminOrder>['pagination'] }> => {
  const response = await api.get<ApiResponse<{ orders: AdminOrder[]; pagination: PaginatedResponse<AdminOrder>['pagination'] }>>('/api/admin/orders', { params });
  return response.data.data!;
};

export const getAdminOrderById = async (id: string): Promise<{ order: AdminOrder }> => {
  const response = await api.get<ApiResponse<{ order: AdminOrder }>>(`/api/admin/orders/${id}`);
  return response.data.data!;
};

export const updateAdminOrderStatus = async (id: string, status: string, reason?: string): Promise<{ order: AdminOrder }> => {
  const response = await api.put<ApiResponse<{ order: AdminOrder }>>(`/api/admin/orders/${id}/status`, { status, reason });
  return response.data.data!;
};

// ============================================
// CATEGORY MANAGEMENT
// ============================================

export const getAdminCategories = async (): Promise<{ categories: AdminCategory[] }> => {
  const response = await api.get<ApiResponse<{ categories: AdminCategory[] }>>('/api/admin/categories');
  return response.data.data!;
};

export const createCategory = async (data: {
  name: string;
  description?: string;
  image_url?: string;
  icon?: string;
  parent_id?: string;
  display_order?: number;
  is_active?: boolean;
}): Promise<{ category: AdminCategory }> => {
  const response = await api.post<ApiResponse<{ category: AdminCategory }>>('/api/admin/categories', data);
  return response.data.data!;
};

export const updateCategory = async (id: string, data: {
  name?: string;
  description?: string;
  image_url?: string;
  icon?: string;
  parent_id?: string | null;
  display_order?: number;
  is_active?: boolean;
}): Promise<{ category: AdminCategory }> => {
  const response = await api.put<ApiResponse<{ category: AdminCategory }>>(`/api/admin/categories/${id}`, data);
  return response.data.data!;
};

export const deleteAdminCategory = async (id: string): Promise<void> => {
  await api.delete(`/api/admin/categories/${id}`);
};

// ============================================
// FARMER DOCUMENT VERIFICATION
// ============================================

export interface FarmerDocEntry {
  url: string;
  status: 'pending' | 'approved' | 'rejected';
  rejection_reason?: string;
  uploaded_at: string;
  reviewed_at?: string;
  reviewed_by?: string;
}

export interface FarmerDocuments {
  aadhar?: FarmerDocEntry;
  pan?: FarmerDocEntry;
  photo?: FarmerDocEntry;
}

export interface FarmerDocumentsResponse {
  farmer: AdminFarmer & {
    profile?: {
      id: string;
      email: string;
      username?: string;
      phone?: string;
      avatar_url?: string;
    };
  };
  documents: FarmerDocuments;
  has_location: boolean;
}

export const getFarmerDocuments = async (farmerId: string): Promise<FarmerDocumentsResponse> => {
  const response = await api.get<ApiResponse<FarmerDocumentsResponse>>(`/api/admin/farmers/${farmerId}/documents`);
  return response.data.data!;
};

export const verifyFarmerDocument = async (
  farmerId: string,
  docType: 'aadhar' | 'pan' | 'photo',
  action: 'approve' | 'reject',
  rejection_reason?: string
): Promise<{ verification_documents: FarmerDocuments; is_verified: boolean }> => {
  const response = await api.put<ApiResponse<{ verification_documents: FarmerDocuments; is_verified: boolean }>>(
    `/api/admin/farmers/${farmerId}/documents/${docType}/verify`,
    { action, rejection_reason }
  );
  return response.data.data!;
};

export const acceptAllFarmerDocuments = async (
  farmerId: string
): Promise<{ verification_documents: FarmerDocuments; is_verified: boolean }> => {
  const response = await api.put<ApiResponse<{ verification_documents: FarmerDocuments; is_verified: boolean }>>(
    `/api/admin/farmers/${farmerId}/documents/accept-all`
  );
  return response.data.data!;
};

export const rejectAllFarmerDocuments = async (
  farmerId: string,
  rejection_reason: string
): Promise<{ verification_documents: FarmerDocuments; is_verified: boolean }> => {
  const response = await api.put<ApiResponse<{ verification_documents: FarmerDocuments; is_verified: boolean }>>(
    `/api/admin/farmers/${farmerId}/documents/reject-all`,
    { rejection_reason }
  );
  return response.data.data!;
};
