/**
 * Addresses Service
 * API functions for managing user delivery addresses
 */

import api, { getErrorMessage } from '../lib/api';

// ============================================
// TYPES
// ============================================

export interface Address {
  id: string;
  user_id: string;
  label: string;
  full_name?: string | null;
  phone?: string | null;
  flat_house: string;
  street_area: string;
  landmark?: string | null;
  city: string;
  state: string;
  pincode: string;
  country: string;
  latitude?: number | null;
  longitude?: number | null;
  is_default: boolean;
  address_type: 'home' | 'work' | 'other';
  delivery_instructions?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AddressInput {
  label: string;
  full_name?: string;
  phone?: string;
  flat_house: string;
  street_area: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  is_default?: boolean;
  address_type?: 'home' | 'work' | 'other';
  delivery_instructions?: string;
}

export interface AddressResponse {
  success: boolean;
  message?: string;
  address?: Address;
  addresses?: Address[];
}

// ============================================
// API FUNCTIONS
// ============================================

/**
 * Get all addresses for the authenticated user
 */
export const getAddresses = async (): Promise<Address[]> => {
  try {
    const response = await api.get<AddressResponse>('/api/addresses');
    return response.data.addresses || [];
  } catch (error) {
    console.error('Get addresses error:', getErrorMessage(error));
    throw error;
  }
};

/**
 * Get a single address by ID
 */
export const getAddressById = async (id: string): Promise<Address | null> => {
  try {
    const response = await api.get<AddressResponse>(`/api/addresses/${id}`);
    return response.data.address || null;
  } catch (error) {
    console.error('Get address error:', getErrorMessage(error));
    throw error;
  }
};

/**
 * Create a new address
 */
export const createAddress = async (address: AddressInput): Promise<Address> => {
  try {
    const response = await api.post<AddressResponse>('/api/addresses', address);
    if (!response.data.address) {
      throw new Error('Failed to create address');
    }
    return response.data.address;
  } catch (error) {
    console.error('Create address error:', getErrorMessage(error));
    throw error;
  }
};

/**
 * Update an existing address
 */
export const updateAddress = async (id: string, address: Partial<AddressInput>): Promise<Address> => {
  try {
    const response = await api.put<AddressResponse>(`/api/addresses/${id}`, address);
    if (!response.data.address) {
      throw new Error('Failed to update address');
    }
    return response.data.address;
  } catch (error) {
    console.error('Update address error:', getErrorMessage(error));
    throw error;
  }
};

/**
 * Delete an address
 */
export const deleteAddress = async (id: string): Promise<void> => {
  try {
    await api.delete(`/api/addresses/${id}`);
  } catch (error) {
    console.error('Delete address error:', getErrorMessage(error));
    throw error;
  }
};

/**
 * Set an address as default
 */
export const setDefaultAddress = async (id: string): Promise<Address> => {
  try {
    const response = await api.put<AddressResponse>(`/api/addresses/${id}/default`);
    if (!response.data.address) {
      throw new Error('Failed to set default address');
    }
    return response.data.address;
  } catch (error) {
    console.error('Set default address error:', getErrorMessage(error));
    throw error;
  }
};

/**
 * Get the default address
 */
export const getDefaultAddress = async (): Promise<Address | null> => {
  try {
    const addresses = await getAddresses();
    return addresses.find(addr => addr.is_default) || addresses[0] || null;
  } catch (error) {
    console.error('Get default address error:', getErrorMessage(error));
    return null;
  }
};

/**
 * Format address for display (single line)
 */
export const formatAddressLine = (address: Address): string => {
  const parts = [
    address.flat_house,
    address.street_area,
    address.landmark,
    address.city,
    address.state,
    address.pincode,
  ].filter(Boolean);
  
  return parts.join(', ');
};

/**
 * Format address for display (multi-line)
 */
export const formatAddressMultiLine = (address: Address): string[] => {
  const lines: string[] = [];
  
  if (address.full_name) lines.push(address.full_name);
  lines.push(address.flat_house);
  lines.push(address.street_area);
  if (address.landmark) lines.push(`Near ${address.landmark}`);
  lines.push(`${address.city}, ${address.state} - ${address.pincode}`);
  if (address.phone) lines.push(`Phone: ${address.phone}`);
  
  return lines;
};

export default {
  getAddresses,
  getAddressById,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  getDefaultAddress,
  formatAddressLine,
  formatAddressMultiLine,
};
