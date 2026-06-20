/**
 * Pincode Service
 * Auto-fill city, state, district from Indian pincode
 * Uses India Post API (free)
 */

export interface PincodeInfo {
  pincode: string;
  city: string;
  district: string;
  state: string;
  country: string;
  postOffices: PostOffice[];
}

export interface PostOffice {
  name: string;
  branchType: string;
  deliveryStatus: string;
  circle: string;
  district: string;
  division: string;
  region: string;
  block: string;
  state: string;
  country: string;
  pincode: string;
}

/**
 * Lookup pincode details using India Post API
 * Returns city, district, state information
 */
export const lookupPincode = async (pincode: string): Promise<PincodeInfo | null> => {
  // Validate pincode format
  if (!/^\d{6}$/.test(pincode)) {
    return null;
  }

  try {
    const response = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);
    
    if (!response.ok) {
      throw new Error('Pincode lookup failed');
    }

    const data = await response.json();
    
    // API returns array with status
    if (!data || !data[0] || data[0].Status !== 'Success' || !data[0].PostOffice?.length) {
      return null;
    }

    const postOffices: PostOffice[] = data[0].PostOffice.map((po: any) => ({
      name: po.Name || '',
      branchType: po.BranchType || '',
      deliveryStatus: po.DeliveryStatus || '',
      circle: po.Circle || '',
      district: po.District || '',
      division: po.Division || '',
      region: po.Region || '',
      block: po.Block || '',
      state: po.State || '',
      country: po.Country || 'India',
      pincode: po.Pincode || pincode,
    }));

    // Use first post office for primary info
    const primary = postOffices[0];

    return {
      pincode,
      city: primary.district, // District is usually the city
      district: primary.district,
      state: primary.state,
      country: primary.country,
      postOffices,
    };
  } catch (error) {
    console.error('Pincode lookup error:', error);
    return null;
  }
};

/**
 * Get list of areas/localities for a pincode
 */
export const getAreasForPincode = async (pincode: string): Promise<string[]> => {
  const info = await lookupPincode(pincode);
  if (!info) return [];
  
  return info.postOffices.map(po => po.name).filter(Boolean);
};

/**
 * Validate if pincode exists
 */
export const validatePincode = async (pincode: string): Promise<boolean> => {
  const info = await lookupPincode(pincode);
  return info !== null;
};

export default {
  lookupPincode,
  getAreasForPincode,
  validatePincode,
};
