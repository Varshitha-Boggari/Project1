/**
 * Addresses Controller
 * Handles CRUD operations for user delivery addresses
 */

import { Response } from 'express';
import { supabase } from '../config/supabase.js';
import { AuthRequest } from '../types/auth.js';

// Address interface
interface AddressInput {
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

/**
 * Get all addresses for the authenticated user
 * GET /api/addresses
 */
export const getAddresses = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { data: addresses, error } = await supabase
      .from('user_addresses')
      .select('*')
      .eq('user_id', req.user.id)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Get addresses error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch addresses' });
      return;
    }

    res.status(200).json({
      success: true,
      addresses: addresses || [],
    });
  } catch (error: any) {
    console.error('Get Addresses Error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching addresses',
    });
  }
};

/**
 * Get a single address by ID
 * GET /api/addresses/:id
 */
export const getAddressById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { id } = req.params;

    const { data: address, error } = await supabase
      .from('user_addresses')
      .select('*')
      .eq('id', id)
      .eq('user_id', req.user.id)
      .single();

    if (error || !address) {
      res.status(404).json({ success: false, message: 'Address not found' });
      return;
    }

    res.status(200).json({
      success: true,
      address,
    });
  } catch (error: any) {
    console.error('Get Address Error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching address',
    });
  }
};

/**
 * Create a new address
 * POST /api/addresses
 */
export const createAddress = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const addressData: AddressInput = req.body;

    // Validate required fields
    if (!addressData.label || !addressData.flat_house || !addressData.street_area || 
        !addressData.city || !addressData.state || !addressData.pincode) {
      res.status(400).json({ 
        success: false, 
        message: 'Please fill all required fields' 
      });
      return;
    }

    // Validate pincode format (6 digits for India)
    if (!/^\d{6}$/.test(addressData.pincode)) {
      res.status(400).json({ 
        success: false, 
        message: 'Please enter a valid 6-digit pincode' 
      });
      return;
    }

    // Check if this is the first address - make it default
    const { count } = await supabase
      .from('user_addresses')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', req.user.id);

    const isFirstAddress = count === 0;

    // Create the address
    const { data: address, error } = await supabase
      .from('user_addresses')
      .insert({
        user_id: req.user.id,
        label: addressData.label.trim(),
        full_name: addressData.full_name?.trim() || null,
        phone: addressData.phone?.trim() || null,
        flat_house: addressData.flat_house.trim(),
        street_area: addressData.street_area.trim(),
        landmark: addressData.landmark?.trim() || null,
        city: addressData.city.trim(),
        state: addressData.state.trim(),
        pincode: addressData.pincode.trim(),
        country: addressData.country || 'India',
        latitude: addressData.latitude || null,
        longitude: addressData.longitude || null,
        is_default: isFirstAddress || addressData.is_default || false,
        address_type: addressData.address_type || 'home',
        delivery_instructions: addressData.delivery_instructions?.trim() || null,
      })
      .select()
      .single();

    if (error) {
      console.error('Create address error:', error);
      res.status(500).json({ success: false, message: 'Failed to create address' });
      return;
    }

    res.status(201).json({
      success: true,
      message: 'Address added successfully',
      address,
    });
  } catch (error: any) {
    console.error('Create Address Error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while creating address',
    });
  }
};

/**
 * Update an existing address
 * PUT /api/addresses/:id
 */
export const updateAddress = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { id } = req.params;
    const addressData: Partial<AddressInput> = req.body;

    // Check if address exists and belongs to user
    const { data: existingAddress, error: fetchError } = await supabase
      .from('user_addresses')
      .select('*')
      .eq('id', id)
      .eq('user_id', req.user.id)
      .single();

    if (fetchError || !existingAddress) {
      res.status(404).json({ success: false, message: 'Address not found' });
      return;
    }

    // Validate pincode if provided
    if (addressData.pincode && !/^\d{6}$/.test(addressData.pincode)) {
      res.status(400).json({ 
        success: false, 
        message: 'Please enter a valid 6-digit pincode' 
      });
      return;
    }

    // Build update object
    const updateData: any = {};
    if (addressData.label) updateData.label = addressData.label.trim();
    if (addressData.full_name !== undefined) updateData.full_name = addressData.full_name?.trim() || null;
    if (addressData.phone !== undefined) updateData.phone = addressData.phone?.trim() || null;
    if (addressData.flat_house) updateData.flat_house = addressData.flat_house.trim();
    if (addressData.street_area) updateData.street_area = addressData.street_area.trim();
    if (addressData.landmark !== undefined) updateData.landmark = addressData.landmark?.trim() || null;
    if (addressData.city) updateData.city = addressData.city.trim();
    if (addressData.state) updateData.state = addressData.state.trim();
    if (addressData.pincode) updateData.pincode = addressData.pincode.trim();
    if (addressData.country) updateData.country = addressData.country;
    if (addressData.latitude !== undefined) updateData.latitude = addressData.latitude;
    if (addressData.longitude !== undefined) updateData.longitude = addressData.longitude;
    if (addressData.is_default !== undefined) updateData.is_default = addressData.is_default;
    if (addressData.address_type) updateData.address_type = addressData.address_type;
    if (addressData.delivery_instructions !== undefined) {
      updateData.delivery_instructions = addressData.delivery_instructions?.trim() || null;
    }

    // Update the address
    const { data: address, error } = await supabase
      .from('user_addresses')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', req.user.id)
      .select()
      .single();

    if (error) {
      console.error('Update address error:', error);
      res.status(500).json({ success: false, message: 'Failed to update address' });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Address updated successfully',
      address,
    });
  } catch (error: any) {
    console.error('Update Address Error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while updating address',
    });
  }
};

/**
 * Delete an address
 * DELETE /api/addresses/:id
 */
export const deleteAddress = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { id } = req.params;

    // Check if address exists and belongs to user
    const { data: existingAddress, error: fetchError } = await supabase
      .from('user_addresses')
      .select('*')
      .eq('id', id)
      .eq('user_id', req.user.id)
      .single();

    if (fetchError || !existingAddress) {
      res.status(404).json({ success: false, message: 'Address not found' });
      return;
    }

    // Delete the address
    const { error } = await supabase
      .from('user_addresses')
      .delete()
      .eq('id', id)
      .eq('user_id', req.user.id);

    if (error) {
      console.error('Delete address error:', error);
      res.status(500).json({ success: false, message: 'Failed to delete address' });
      return;
    }

    // If the deleted address was default, set another as default
    if (existingAddress.is_default) {
      const { data: remainingAddresses } = await supabase
        .from('user_addresses')
        .select('id')
        .eq('user_id', req.user.id)
        .order('created_at', { ascending: false })
        .limit(1);

      if (remainingAddresses && remainingAddresses.length > 0) {
        await supabase
          .from('user_addresses')
          .update({ is_default: true })
          .eq('id', remainingAddresses[0].id);
      }
    }

    res.status(200).json({
      success: true,
      message: 'Address deleted successfully',
    });
  } catch (error: any) {
    console.error('Delete Address Error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while deleting address',
    });
  }
};

/**
 * Set an address as default
 * PUT /api/addresses/:id/default
 */
export const setDefaultAddress = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { id } = req.params;

    // Check if address exists and belongs to user
    const { data: existingAddress, error: fetchError } = await supabase
      .from('user_addresses')
      .select('*')
      .eq('id', id)
      .eq('user_id', req.user.id)
      .single();

    if (fetchError || !existingAddress) {
      res.status(404).json({ success: false, message: 'Address not found' });
      return;
    }

    // The database trigger will handle unsetting other defaults
    const { data: address, error } = await supabase
      .from('user_addresses')
      .update({ is_default: true })
      .eq('id', id)
      .eq('user_id', req.user.id)
      .select()
      .single();

    if (error) {
      console.error('Set default address error:', error);
      res.status(500).json({ success: false, message: 'Failed to set default address' });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Default address updated',
      address,
    });
  } catch (error: any) {
    console.error('Set Default Address Error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while setting default address',
    });
  }
};

export default {
  getAddresses,
  getAddressById,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
};
