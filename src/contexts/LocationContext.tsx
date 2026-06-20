/**
 * Location Context
 * Global location state management with geolocation and address handling
 */

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { toast } from 'sonner';

// ============================================
// TYPES
// ============================================

export interface Address {
  id?: string;
  type: 'home' | 'work' | 'other';
  label?: string;
  fullAddress: string;
  locality?: string;
  city: string;
  state: string;
  pincode: string;
  landmark?: string;
  latitude?: number;
  longitude?: number;
  isDefault?: boolean;
}

export interface LocationState {
  latitude: number;
  longitude: number;
  address: string;
  shortAddress: string;
  city: string;
  state: string;
  pincode: string;
}

interface LocationContextType {
  // State
  currentLocation: LocationState | null;
  savedAddresses: Address[];
  isLocating: boolean;
  isLocationModalOpen: boolean;
  locationError: string | null;
  
  // Actions
  detectCurrentLocation: () => Promise<boolean>;
  setLocation: (location: LocationState) => void;
  setLocationFromAddress: (address: Address) => void;
  openLocationModal: () => void;
  closeLocationModal: () => void;
  addSavedAddress: (address: Address) => void;
  removeSavedAddress: (id: string) => void;
  clearLocation: () => void;
}

// ============================================
// CONSTANTS
// ============================================

const LOCATION_STORAGE_KEY = 'farm2home_location';
const ADDRESSES_STORAGE_KEY = 'farm2home_addresses';

// ============================================
// CONTEXT
// ============================================

const LocationContext = createContext<LocationContextType | undefined>(undefined);

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Reverse geocode coordinates to address using OpenStreetMap Nominatim (free)
 */
const reverseGeocode = async (lat: number, lng: number): Promise<LocationState | null> => {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
      {
        headers: {
          'Accept-Language': 'en',
        },
      }
    );
    
    if (!response.ok) throw new Error('Geocoding failed');
    
    const data = await response.json();
    const address = data.address || {};
    
    // Build full address
    const parts = [];
    if (address.road) parts.push(address.road);
    if (address.neighbourhood) parts.push(address.neighbourhood);
    if (address.suburb) parts.push(address.suburb);
    
    const city = address.city || address.town || address.village || address.county || '';
    const state = address.state || '';
    const pincode = address.postcode || '';
    
    // Short address for display
    const shortAddress = address.suburb || address.neighbourhood || address.road || city;
    
    return {
      latitude: lat,
      longitude: lng,
      address: data.display_name || parts.join(', '),
      shortAddress: shortAddress,
      city,
      state,
      pincode,
    };
  } catch (error) {
    console.error('Reverse geocoding error:', error);
    return null;
  }
};

/**
 * Search for addresses using OpenStreetMap Nominatim
 */
export const searchAddresses = async (query: string): Promise<Array<{
  displayName: string;
  shortName: string;
  city: string;
  state: string;
  pincode: string;
  lat: number;
  lng: number;
}>> => {
  if (!query || query.length < 3) return [];
  
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=in&addressdetails=1&limit=5`,
      {
        headers: {
          'Accept-Language': 'en',
        },
      }
    );
    
    if (!response.ok) return [];
    
    const data = await response.json();
    
    return data.map((item: any) => {
      const address = item.address || {};
      const city = address.city || address.town || address.village || address.county || '';
      const state = address.state || '';
      const pincode = address.postcode || '';
      
      // Create short name
      const shortName = address.suburb || address.neighbourhood || address.road || 
                       address.city || address.town || item.display_name.split(',')[0];
      
      return {
        displayName: item.display_name,
        shortName,
        city,
        state,
        pincode,
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon),
      };
    });
  } catch (error) {
    console.error('Address search error:', error);
    return [];
  }
};

// ============================================
// PROVIDER
// ============================================

export function LocationProvider({ children }: { children: ReactNode }) {
  const [currentLocation, setCurrentLocation] = useState<LocationState | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [isLocating, setIsLocating] = useState(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Load saved location and addresses on mount
  useEffect(() => {
    const savedLocation = localStorage.getItem(LOCATION_STORAGE_KEY);
    const savedAddressesData = localStorage.getItem(ADDRESSES_STORAGE_KEY);
    
    if (savedLocation) {
      try {
        setCurrentLocation(JSON.parse(savedLocation));
      } catch {
        localStorage.removeItem(LOCATION_STORAGE_KEY);
      }
    }
    
    if (savedAddressesData) {
      try {
        setSavedAddresses(JSON.parse(savedAddressesData));
      } catch {
        localStorage.removeItem(ADDRESSES_STORAGE_KEY);
      }
    }
  }, []);

  // Save location to localStorage when it changes
  useEffect(() => {
    if (currentLocation) {
      localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(currentLocation));
    }
  }, [currentLocation]);

  // Save addresses to localStorage when they change
  useEffect(() => {
    localStorage.setItem(ADDRESSES_STORAGE_KEY, JSON.stringify(savedAddresses));
  }, [savedAddresses]);

  /**
   * Detect current location using browser Geolocation API
   * Uses watchPosition with multiple readings for better accuracy
   */
  const detectCurrentLocation = useCallback(async (): Promise<boolean> => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser');
      toast.error('Location not supported', {
        description: 'Your browser does not support location services',
      });
      return false;
    }

    setIsLocating(true);
    setLocationError(null);

    return new Promise((resolve) => {
      let bestPosition: GeolocationPosition | null = null;
      let watchId: number;
      let resolved = false;

      const processPosition = async (position: GeolocationPosition) => {
        if (resolved) return;

        // Keep the most accurate reading
        if (!bestPosition || position.coords.accuracy < bestPosition.coords.accuracy) {
          bestPosition = position;
        }

        // If accuracy is good enough (< 100m), use it immediately
        if (position.coords.accuracy < 100) {
          navigator.geolocation.clearWatch(watchId);
          resolved = true;

          const { latitude, longitude } = position.coords;
          const locationData = await reverseGeocode(latitude, longitude);
          
          if (locationData) {
            setCurrentLocation(locationData);
            setIsLocationModalOpen(false);
            toast.success('Location detected!', {
              description: locationData.shortAddress || locationData.city,
            });
          } else {
            setCurrentLocation({
              latitude,
              longitude,
              address: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
              shortAddress: 'Current Location',
              city: '',
              state: '',
              pincode: '',
            });
            setIsLocationModalOpen(false);
            toast.success('Location detected!');
          }
          setIsLocating(false);
          resolve(true);
        }
      };

      watchId = navigator.geolocation.watchPosition(
        processPosition,
        (error) => {
          if (resolved) return;
          navigator.geolocation.clearWatch(watchId);
          
          // If we have any position, use it
          if (bestPosition) {
            resolved = true;
            const { latitude, longitude } = bestPosition.coords;
            reverseGeocode(latitude, longitude).then((locationData) => {
              if (locationData) {
                setCurrentLocation(locationData);
                setIsLocationModalOpen(false);
                toast.success('Location detected!', {
                  description: locationData.shortAddress || locationData.city,
                });
              }
              setIsLocating(false);
              resolve(true);
            });
            return;
          }

          setIsLocating(false);
          let errorMessage = 'Unable to detect location';
          
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = 'Location permission denied. Please enable location access in your browser settings.';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'Location information is unavailable.';
              break;
            case error.TIMEOUT:
              errorMessage = 'Location request timed out.';
              break;
          }
          
          setLocationError(errorMessage);
          toast.error('Location Error', { description: errorMessage });
          resolve(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        }
      );

      // Fallback: after 8 seconds, use best reading we have
      setTimeout(() => {
        if (!resolved && bestPosition) {
          navigator.geolocation.clearWatch(watchId);
          resolved = true;
          
          const { latitude, longitude } = bestPosition.coords;
          reverseGeocode(latitude, longitude).then((locationData) => {
            if (locationData) {
              setCurrentLocation(locationData);
              setIsLocationModalOpen(false);
              toast.success('Location detected!', {
                description: locationData.shortAddress || locationData.city,
              });
            } else {
              setCurrentLocation({
                latitude,
                longitude,
                address: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
                shortAddress: 'Current Location',
                city: '',
                state: '',
                pincode: '',
              });
              setIsLocationModalOpen(false);
              toast.success('Location detected!');
            }
            setIsLocating(false);
            resolve(true);
          });
        } else if (!resolved) {
          navigator.geolocation.clearWatch(watchId);
          setIsLocating(false);
          setLocationError('Location request timed out');
          toast.error('Location Error', { description: 'Location request timed out. Please try again.' });
          resolve(false);
        }
      }, 8000);
    });
  }, []);

  const setLocation = useCallback((location: LocationState) => {
    setCurrentLocation(location);
    setIsLocationModalOpen(false);
  }, []);

  const setLocationFromAddress = useCallback((address: Address) => {
    setCurrentLocation({
      latitude: address.latitude || 0,
      longitude: address.longitude || 0,
      address: address.fullAddress,
      shortAddress: address.label || address.locality || address.city,
      city: address.city,
      state: address.state,
      pincode: address.pincode,
    });
    setIsLocationModalOpen(false);
  }, []);

  const openLocationModal = useCallback(() => {
    setIsLocationModalOpen(true);
  }, []);

  const closeLocationModal = useCallback(() => {
    setIsLocationModalOpen(false);
  }, []);

  const addSavedAddress = useCallback((address: Address) => {
    const newAddress = {
      ...address,
      id: address.id || Date.now().toString(),
    };
    setSavedAddresses((prev) => [...prev, newAddress]);
  }, []);

  const removeSavedAddress = useCallback((id: string) => {
    setSavedAddresses((prev) => prev.filter((addr) => addr.id !== id));
  }, []);

  const clearLocation = useCallback(() => {
    setCurrentLocation(null);
    localStorage.removeItem(LOCATION_STORAGE_KEY);
  }, []);

  return (
    <LocationContext.Provider
      value={{
        currentLocation,
        savedAddresses,
        isLocating,
        isLocationModalOpen,
        locationError,
        detectCurrentLocation,
        setLocation,
        setLocationFromAddress,
        openLocationModal,
        closeLocationModal,
        addSavedAddress,
        removeSavedAddress,
        clearLocation,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

// ============================================
// HOOK
// ============================================

export function useLocation() {
  const context = useContext(LocationContext);
  if (context === undefined) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
}
