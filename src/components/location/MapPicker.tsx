/**
 * MapPicker Component
 * Interactive map for selecting and adjusting location
 * Uses Leaflet (free, open-source)
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Navigation, Loader2, Check, X, Search, LocateFixed } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

// Leaflet CSS - loaded dynamically
const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';

interface MapPickerProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (location: {
    latitude: number;
    longitude: number;
    address: string;
    city: string;
    state: string;
    pincode: string;
    locality: string;
  }) => void;
  initialLat?: number;
  initialLng?: number;
  title?: string;
}

interface LocationData {
  latitude: number;
  longitude: number;
  address: string;
  city: string;
  state: string;
  pincode: string;
  locality: string;
}

// Load script dynamically
const loadScript = (src: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve();
    script.onerror = reject;
    document.head.appendChild(script);
  });
};

// Load CSS dynamically
const loadCSS = (href: string): Promise<void> => {
  return new Promise((resolve) => {
    if (document.querySelector(`link[href="${href}"]`)) {
      resolve();
      return;
    }
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.onload = () => resolve();
    document.head.appendChild(link);
  });
};

// Reverse geocode using Nominatim
const reverseGeocode = async (lat: number, lng: number): Promise<LocationData> => {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
      { headers: { 'Accept-Language': 'en' } }
    );
    
    if (!response.ok) throw new Error('Geocoding failed');
    
    const data = await response.json();
    const addr = data.address || {};
    
    const locality = [addr.road, addr.neighbourhood, addr.suburb].filter(Boolean).join(', ');
    const city = addr.city || addr.town || addr.village || addr.county || '';
    const state = addr.state || '';
    const pincode = addr.postcode || '';
    
    const addressParts = [locality, city, state, pincode].filter(Boolean);
    
    return {
      latitude: lat,
      longitude: lng,
      address: addressParts.join(', '),
      city,
      state,
      pincode,
      locality,
    };
  } catch (error) {
    return {
      latitude: lat,
      longitude: lng,
      address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
      city: '',
      state: '',
      pincode: '',
      locality: '',
    };
  }
};

// Search places using Nominatim
const searchPlaces = async (query: string): Promise<Array<{ lat: number; lng: number; display: string }>> => {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=in&limit=5`,
      { headers: { 'Accept-Language': 'en' } }
    );
    
    if (!response.ok) return [];
    
    const data = await response.json();
    return data.map((item: any) => ({
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
      display: item.display_name,
    }));
  } catch {
    return [];
  }
};

export const MapPicker = ({
  isOpen,
  onClose,
  onConfirm,
  initialLat,
  initialLng,
  title = 'Select Location',
}: MapPickerProps) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const [location, setLocation] = useState<LocationData | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ lat: number; lng: number; display: string }>>([]);
  const [showResults, setShowResults] = useState(false);

  // Default center (India)
  const defaultLat = initialLat || 20.5937;
  const defaultLng = initialLng || 78.9629;
  const defaultZoom = initialLat && initialLng ? 16 : 5;

  // Load Leaflet
  useEffect(() => {
    if (!isOpen) return;

    const loadLeaflet = async () => {
      try {
        await loadCSS(LEAFLET_CSS);
        await loadScript(LEAFLET_JS);
        setLeafletLoaded(true);
      } catch (error) {
        console.error('Failed to load Leaflet:', error);
      }
    };

    loadLeaflet();
  }, [isOpen]);

  // Initialize map
  useEffect(() => {
    if (!isOpen || !leafletLoaded || !mapContainerRef.current) return;
    if (mapRef.current) return; // Already initialized

    const L = (window as any).L;
    if (!L) return;

    // Create map
    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      attributionControl: true,
    }).setView([defaultLat, defaultLng], defaultZoom);

    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    // Custom marker icon
    const customIcon = L.divIcon({
      className: 'custom-marker',
      html: `<div style="
        width: 40px;
        height: 40px;
        background: #16a34a;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 8px rgba(0,0,0,0.3);
        border: 3px solid white;
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" style="transform: rotate(45deg);">
          <circle cx="12" cy="10" r="3"/>
          <path d="M12 21.7C17.3 17 20 13 20 10a8 8 0 1 0-16 0c0 3 2.7 7 8 11.7z"/>
        </svg>
      </div>`,
      iconSize: [40, 40],
      iconAnchor: [20, 40],
    });

    // Add draggable marker
    const marker = L.marker([defaultLat, defaultLng], {
      draggable: true,
      icon: customIcon,
    }).addTo(map);

    // Update location on marker drag
    marker.on('dragend', async () => {
      const pos = marker.getLatLng();
      setIsGeocoding(true);
      const locationData = await reverseGeocode(pos.lat, pos.lng);
      setLocation(locationData);
      setIsGeocoding(false);
    });

    // Update marker on map click
    map.on('click', async (e: any) => {
      const { lat, lng } = e.latlng;
      marker.setLatLng([lat, lng]);
      setIsGeocoding(true);
      const locationData = await reverseGeocode(lat, lng);
      setLocation(locationData);
      setIsGeocoding(false);
    });

    mapRef.current = map;
    markerRef.current = marker;
    setIsLoading(false);

    // Get initial location
    if (initialLat && initialLng) {
      reverseGeocode(initialLat, initialLng).then(setLocation);
    }

    // Cleanup
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
  }, [isOpen, leafletLoaded, defaultLat, defaultLng, defaultZoom, initialLat, initialLng]);

  // Detect current location with improved accuracy
  const detectCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      return;
    }

    setIsDetecting(true);
    let bestPosition: GeolocationPosition | null = null;
    let resolved = false;

    // Use watchPosition for better accuracy - take best of multiple readings
    const watchId = navigator.geolocation.watchPosition(
      async (position) => {
        if (resolved) return;
        
        // Keep the most accurate reading
        if (!bestPosition || position.coords.accuracy < bestPosition.coords.accuracy) {
          bestPosition = position;
        }

        // If accuracy is good enough (< 100m), use it
        if (position.coords.accuracy < 100) {
          resolved = true;
          navigator.geolocation.clearWatch(watchId);
          
          const { latitude, longitude } = position.coords;
          
          // Update map and marker
          if (mapRef.current && markerRef.current) {
            mapRef.current.setView([latitude, longitude], 17);
            markerRef.current.setLatLng([latitude, longitude]);
          }
          
          setIsGeocoding(true);
          const locationData = await reverseGeocode(latitude, longitude);
          setLocation(locationData);
          setIsGeocoding(false);
          setIsDetecting(false);
        }
      },
      (error) => {
        if (resolved) return;
        console.error('Geolocation error:', error);
        navigator.geolocation.clearWatch(watchId);
        
        // Use best position we got if any
        if (bestPosition) {
          resolved = true;
          const { latitude, longitude } = bestPosition.coords;
          if (mapRef.current && markerRef.current) {
            mapRef.current.setView([latitude, longitude], 16);
            markerRef.current.setLatLng([latitude, longitude]);
          }
          reverseGeocode(latitude, longitude).then((data) => {
            setLocation(data);
            setIsDetecting(false);
          });
        } else {
          setIsDetecting(false);
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );

    // Fallback: after 6 seconds, use best reading we have
    setTimeout(() => {
      if (resolved) return;
      navigator.geolocation.clearWatch(watchId);
      
      if (bestPosition) {
        resolved = true;
        const { latitude, longitude } = bestPosition.coords;
        if (mapRef.current && markerRef.current) {
          mapRef.current.setView([latitude, longitude], 16);
          markerRef.current.setLatLng([latitude, longitude]);
        }
        reverseGeocode(latitude, longitude).then((data) => {
          setLocation(data);
          setIsDetecting(false);
          setIsGeocoding(false);
        });
      } else {
        setIsDetecting(false);
      }
    }, 6000);
  }, []);

  // Search handler
  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    const results = await searchPlaces(searchQuery);
    setSearchResults(results);
    setShowResults(true);
  };

  // Select search result
  const selectSearchResult = async (result: { lat: number; lng: number; display: string }) => {
    if (mapRef.current && markerRef.current) {
      mapRef.current.setView([result.lat, result.lng], 17);
      markerRef.current.setLatLng([result.lat, result.lng]);
    }
    
    setIsGeocoding(true);
    const locationData = await reverseGeocode(result.lat, result.lng);
    setLocation(locationData);
    setIsGeocoding(false);
    setShowResults(false);
    setSearchQuery('');
  };

  // Handle confirm
  const handleConfirm = () => {
    if (location) {
      onConfirm(location);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <MapPin className="h-5 w-5 text-green-600" />
            {title}
          </h2>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Search Bar */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Input
                placeholder="Search for area, street, locality..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="pr-10"
              />
              <Search 
                className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 cursor-pointer"
                onClick={handleSearch}
              />
            </div>
            <Button
              variant="outline"
              onClick={detectCurrentLocation}
              disabled={isDetecting}
              className="gap-2 border-green-600 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20"
            >
              {isDetecting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LocateFixed className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">Locate Me</span>
            </Button>
          </div>
          
          {/* Search Results Dropdown */}
          {showResults && searchResults.length > 0 && (
            <div className="absolute left-4 right-4 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-10 max-h-48 overflow-y-auto">
              {searchResults.map((result, index) => (
                <button
                  key={index}
                  onClick={() => selectSearchResult(result)}
                  className="w-full text-left px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-700 text-sm text-gray-700 dark:text-gray-300 border-b last:border-b-0 border-gray-100 dark:border-gray-700"
                >
                  <MapPin className="h-4 w-4 inline mr-2 text-green-600" />
                  {result.display}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Map Container */}
        <div className="relative flex-1 min-h-[300px]">
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-100 dark:bg-gray-900">
              <Loader2 className="h-8 w-8 animate-spin text-green-600" />
            </div>
          )}
          <div ref={mapContainerRef} className="w-full h-full min-h-[300px]" />
          
          {/* Center crosshair indicator */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-[1000]">
            <div className="w-6 h-6 border-2 border-green-600 rounded-full opacity-30" />
          </div>
        </div>

        {/* Selected Location Info */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
          {isGeocoding ? (
            <div className="flex items-center gap-2 text-gray-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Getting address...</span>
            </div>
          ) : location ? (
            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <MapPin className="h-5 w-5 text-green-600 mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium text-gray-900 dark:text-white text-sm">
                    {location.locality || location.city || 'Selected Location'}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {location.address}
                  </p>
                  {location.pincode && (
                    <p className="text-xs text-green-600 mt-1">
                      Pincode: {location.pincode}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-500">
              Drag the marker or tap on the map to select location
            </p>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex gap-3">
          <Button variant="outline" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!location || isGeocoding}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white"
          >
            <Check className="h-4 w-4 mr-2" />
            Confirm Location
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default MapPicker;
