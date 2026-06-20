/**
 * Location Selector Component
 * Full-featured location picker with current location detection and address search
 */

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin,
  Navigation,
  Search,
  X,
  Home,
  Briefcase,
  MapPinned,
  Loader2,
  ChevronRight,
  ChevronDown,
  Clock,
  Building2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLocation, searchAddresses, LocationState } from "@/contexts/LocationContext";
import { cn } from "@/lib/utils";

// Popular cities in India
const popularCities = [
  { name: "Delhi NCR", state: "Delhi", lat: 28.6139, lng: 77.2090 },
  { name: "Mumbai", state: "Maharashtra", lat: 19.0760, lng: 72.8777 },
  { name: "Bengaluru", state: "Karnataka", lat: 12.9716, lng: 77.5946 },
  { name: "Hyderabad", state: "Telangana", lat: 17.3850, lng: 78.4867 },
  { name: "Chennai", state: "Tamil Nadu", lat: 13.0827, lng: 80.2707 },
  { name: "Kolkata", state: "West Bengal", lat: 22.5726, lng: 88.3639 },
];

// All major cities in India (alphabetically sorted)
const allCities = [
  { name: "Agartala", state: "Tripura", lat: 23.8315, lng: 91.2868 },
  { name: "Agra", state: "Uttar Pradesh", lat: 27.1767, lng: 78.0081 },
  { name: "Ahmedabad", state: "Gujarat", lat: 23.0225, lng: 72.5714 },
  { name: "Aizawl", state: "Mizoram", lat: 23.7271, lng: 92.7176 },
  { name: "Ajmer", state: "Rajasthan", lat: 26.4499, lng: 74.6399 },
  { name: "Aligarh", state: "Uttar Pradesh", lat: 27.8974, lng: 78.0880 },
  { name: "Allahabad", state: "Uttar Pradesh", lat: 25.4358, lng: 81.8463 },
  { name: "Amravati", state: "Maharashtra", lat: 20.9320, lng: 77.7523 },
  { name: "Amritsar", state: "Punjab", lat: 31.6340, lng: 74.8723 },
  { name: "Aurangabad", state: "Maharashtra", lat: 19.8762, lng: 75.3433 },
  { name: "Bangalore", state: "Karnataka", lat: 12.9716, lng: 77.5946 },
  { name: "Bareilly", state: "Uttar Pradesh", lat: 28.3670, lng: 79.4304 },
  { name: "Belgaum", state: "Karnataka", lat: 15.8497, lng: 74.4977 },
  { name: "Bhavnagar", state: "Gujarat", lat: 21.7645, lng: 72.1519 },
  { name: "Bhilai", state: "Chhattisgarh", lat: 21.2094, lng: 81.4285 },
  { name: "Bhopal", state: "Madhya Pradesh", lat: 23.2599, lng: 77.4126 },
  { name: "Bhubaneswar", state: "Odisha", lat: 20.2961, lng: 85.8245 },
  { name: "Bikaner", state: "Rajasthan", lat: 28.0229, lng: 73.3119 },
  { name: "Bilaspur", state: "Chhattisgarh", lat: 22.0797, lng: 82.1391 },
  { name: "Bokaro", state: "Jharkhand", lat: 23.6693, lng: 86.1511 },
  { name: "Chandigarh", state: "Chandigarh", lat: 30.7333, lng: 76.7794 },
  { name: "Chennai", state: "Tamil Nadu", lat: 13.0827, lng: 80.2707 },
  { name: "Coimbatore", state: "Tamil Nadu", lat: 11.0168, lng: 76.9558 },
  { name: "Cuttack", state: "Odisha", lat: 20.4625, lng: 85.8830 },
  { name: "Dehradun", state: "Uttarakhand", lat: 30.3165, lng: 78.0322 },
  { name: "Delhi", state: "Delhi", lat: 28.6139, lng: 77.2090 },
  { name: "Dhanbad", state: "Jharkhand", lat: 23.7957, lng: 86.4304 },
  { name: "Durgapur", state: "West Bengal", lat: 23.5204, lng: 87.3119 },
  { name: "Erode", state: "Tamil Nadu", lat: 11.3410, lng: 77.7172 },
  { name: "Faridabad", state: "Haryana", lat: 28.4089, lng: 77.3178 },
  { name: "Firozabad", state: "Uttar Pradesh", lat: 27.1591, lng: 78.3957 },
  { name: "Gandhinagar", state: "Gujarat", lat: 23.2156, lng: 72.6369 },
  { name: "Gaya", state: "Bihar", lat: 24.7914, lng: 85.0002 },
  { name: "Ghaziabad", state: "Uttar Pradesh", lat: 28.6692, lng: 77.4538 },
  { name: "Gorakhpur", state: "Uttar Pradesh", lat: 26.7606, lng: 83.3732 },
  { name: "Guntur", state: "Andhra Pradesh", lat: 16.3067, lng: 80.4365 },
  { name: "Gurgaon", state: "Haryana", lat: 28.4595, lng: 77.0266 },
  { name: "Guwahati", state: "Assam", lat: 26.1445, lng: 91.7362 },
  { name: "Gwalior", state: "Madhya Pradesh", lat: 26.2183, lng: 78.1828 },
  { name: "Haridwar", state: "Uttarakhand", lat: 29.9457, lng: 78.1642 },
  { name: "Hubli", state: "Karnataka", lat: 15.3647, lng: 75.1240 },
  { name: "Hyderabad", state: "Telangana", lat: 17.3850, lng: 78.4867 },
  { name: "Imphal", state: "Manipur", lat: 24.8170, lng: 93.9368 },
  { name: "Indore", state: "Madhya Pradesh", lat: 22.7196, lng: 75.8577 },
  { name: "Itanagar", state: "Arunachal Pradesh", lat: 27.0844, lng: 93.6053 },
  { name: "Jabalpur", state: "Madhya Pradesh", lat: 23.1815, lng: 79.9864 },
  { name: "Jaipur", state: "Rajasthan", lat: 26.9124, lng: 75.7873 },
  { name: "Jalandhar", state: "Punjab", lat: 31.3260, lng: 75.5762 },
  { name: "Jammu", state: "Jammu & Kashmir", lat: 32.7266, lng: 74.8570 },
  { name: "Jamnagar", state: "Gujarat", lat: 22.4707, lng: 70.0577 },
  { name: "Jamshedpur", state: "Jharkhand", lat: 22.8046, lng: 86.2029 },
  { name: "Jhansi", state: "Uttar Pradesh", lat: 25.4484, lng: 78.5685 },
  { name: "Jodhpur", state: "Rajasthan", lat: 26.2389, lng: 73.0243 },
  { name: "Kakinada", state: "Andhra Pradesh", lat: 16.9891, lng: 82.2475 },
  { name: "Kannur", state: "Kerala", lat: 11.8745, lng: 75.3704 },
  { name: "Kanpur", state: "Uttar Pradesh", lat: 26.4499, lng: 80.3319 },
  { name: "Karnal", state: "Haryana", lat: 29.6857, lng: 76.9905 },
  { name: "Kochi", state: "Kerala", lat: 9.9312, lng: 76.2673 },
  { name: "Kohima", state: "Nagaland", lat: 25.6751, lng: 94.1086 },
  { name: "Kolhapur", state: "Maharashtra", lat: 16.7050, lng: 74.2433 },
  { name: "Kolkata", state: "West Bengal", lat: 22.5726, lng: 88.3639 },
  { name: "Kota", state: "Rajasthan", lat: 25.2138, lng: 75.8648 },
  { name: "Kozhikode", state: "Kerala", lat: 11.2588, lng: 75.7804 },
  { name: "Kurnool", state: "Andhra Pradesh", lat: 15.8281, lng: 78.0373 },
  { name: "Lucknow", state: "Uttar Pradesh", lat: 26.8467, lng: 80.9462 },
  { name: "Ludhiana", state: "Punjab", lat: 30.9010, lng: 75.8573 },
  { name: "Madurai", state: "Tamil Nadu", lat: 9.9252, lng: 78.1198 },
  { name: "Mangalore", state: "Karnataka", lat: 12.9141, lng: 74.8560 },
  { name: "Meerut", state: "Uttar Pradesh", lat: 28.9845, lng: 77.7064 },
  { name: "Moradabad", state: "Uttar Pradesh", lat: 28.8386, lng: 78.7733 },
  { name: "Mumbai", state: "Maharashtra", lat: 19.0760, lng: 72.8777 },
  { name: "Muzaffarnagar", state: "Uttar Pradesh", lat: 29.4727, lng: 77.7085 },
  { name: "Mysore", state: "Karnataka", lat: 12.2958, lng: 76.6394 },
  { name: "Nagpur", state: "Maharashtra", lat: 21.1458, lng: 79.0882 },
  { name: "Nanded", state: "Maharashtra", lat: 19.1383, lng: 77.3210 },
  { name: "Nashik", state: "Maharashtra", lat: 19.9975, lng: 73.7898 },
  { name: "Nellore", state: "Andhra Pradesh", lat: 14.4426, lng: 79.9865 },
  { name: "New Delhi", state: "Delhi", lat: 28.6139, lng: 77.2090 },
  { name: "Noida", state: "Uttar Pradesh", lat: 28.5355, lng: 77.3910 },
  { name: "Panaji", state: "Goa", lat: 15.4909, lng: 73.8278 },
  { name: "Panipat", state: "Haryana", lat: 29.3909, lng: 76.9635 },
  { name: "Patna", state: "Bihar", lat: 25.5941, lng: 85.1376 },
  { name: "Pondicherry", state: "Puducherry", lat: 11.9416, lng: 79.8083 },
  { name: "Pune", state: "Maharashtra", lat: 18.5204, lng: 73.8567 },
  { name: "Raipur", state: "Chhattisgarh", lat: 21.2514, lng: 81.6296 },
  { name: "Rajkot", state: "Gujarat", lat: 22.3039, lng: 70.8022 },
  { name: "Ranchi", state: "Jharkhand", lat: 23.3441, lng: 85.3096 },
  { name: "Rourkela", state: "Odisha", lat: 22.2604, lng: 84.8536 },
  { name: "Saharanpur", state: "Uttar Pradesh", lat: 29.9680, lng: 77.5510 },
  { name: "Salem", state: "Tamil Nadu", lat: 11.6643, lng: 78.1460 },
  { name: "Sangli", state: "Maharashtra", lat: 16.8524, lng: 74.5815 },
  { name: "Shillong", state: "Meghalaya", lat: 25.5788, lng: 91.8933 },
  { name: "Shimla", state: "Himachal Pradesh", lat: 31.1048, lng: 77.1734 },
  { name: "Siliguri", state: "West Bengal", lat: 26.7271, lng: 88.6393 },
  { name: "Solapur", state: "Maharashtra", lat: 17.6599, lng: 75.9064 },
  { name: "Srinagar", state: "Jammu & Kashmir", lat: 34.0837, lng: 74.7973 },
  { name: "Surat", state: "Gujarat", lat: 21.1702, lng: 72.8311 },
  { name: "Thane", state: "Maharashtra", lat: 19.2183, lng: 72.9781 },
  { name: "Thiruvananthapuram", state: "Kerala", lat: 8.5241, lng: 76.9366 },
  { name: "Thrissur", state: "Kerala", lat: 10.5276, lng: 76.2144 },
  { name: "Tiruchirappalli", state: "Tamil Nadu", lat: 10.7905, lng: 78.7047 },
  { name: "Tirunelveli", state: "Tamil Nadu", lat: 8.7139, lng: 77.7567 },
  { name: "Tirupati", state: "Andhra Pradesh", lat: 13.6288, lng: 79.4192 },
  { name: "Udaipur", state: "Rajasthan", lat: 24.5854, lng: 73.7125 },
  { name: "Ujjain", state: "Madhya Pradesh", lat: 23.1765, lng: 75.7885 },
  { name: "Vadodara", state: "Gujarat", lat: 22.3072, lng: 73.1812 },
  { name: "Varanasi", state: "Uttar Pradesh", lat: 25.3176, lng: 82.9739 },
  { name: "Vellore", state: "Tamil Nadu", lat: 12.9165, lng: 79.1325 },
  { name: "Vijayawada", state: "Andhra Pradesh", lat: 16.5062, lng: 80.6480 },
  { name: "Visakhapatnam", state: "Andhra Pradesh", lat: 17.6868, lng: 83.2185 },
  { name: "Warangal", state: "Telangana", lat: 17.9784, lng: 79.5941 },
];

interface SearchResult {
  displayName: string;
  shortName: string;
  city: string;
  state: string;
  pincode: string;
  lat: number;
  lng: number;
}

export function LocationSelector() {
  const {
    currentLocation,
    savedAddresses,
    isLocating,
    isLocationModalOpen,
    detectCurrentLocation,
    setLocation,
    setLocationFromAddress,
    closeLocationModal,
  } = useLocation();

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [recentLocations, setRecentLocations] = useState<LocationState[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout>();

  // Load recent locations from localStorage
  useEffect(() => {
    const stored = localStorage.getItem("farm2home_recent_locations");
    if (stored) {
      try {
        setRecentLocations(JSON.parse(stored));
      } catch {
        // Ignore
      }
    }
  }, []);

  // Focus search input when modal opens
  useEffect(() => {
    if (isLocationModalOpen && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 100);
    }
  }, [isLocationModalOpen]);

  // Debounced search
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (searchQuery.length >= 3) {
      setIsSearching(true);
      searchTimeoutRef.current = setTimeout(async () => {
        const results = await searchAddresses(searchQuery);
        setSearchResults(results);
        setIsSearching(false);
      }, 300);
    } else {
      setSearchResults([]);
      setIsSearching(false);
    }

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchQuery]);

  const handleSelectSearchResult = (result: SearchResult) => {
    const newLocation: LocationState = {
      latitude: result.lat,
      longitude: result.lng,
      address: result.displayName,
      shortAddress: result.shortName,
      city: result.city,
      state: result.state,
      pincode: result.pincode,
    };

    // Add to recent locations
    const updatedRecent = [
      newLocation,
      ...recentLocations.filter(
        (loc) => loc.address !== newLocation.address
      ).slice(0, 4),
    ];
    setRecentLocations(updatedRecent);
    localStorage.setItem("farm2home_recent_locations", JSON.stringify(updatedRecent));

    setLocation(newLocation);
    setSearchQuery("");
    setSearchResults([]);
  };

  const handleSelectCity = (city: { name: string; state: string; lat: number; lng: number }) => {
    const newLocation: LocationState = {
      latitude: city.lat,
      longitude: city.lng,
      address: `${city.name}, ${city.state}`,
      shortAddress: city.name,
      city: city.name,
      state: city.state,
      pincode: "",
    };

    // Add to recent locations
    const updatedRecent = [
      newLocation,
      ...recentLocations.filter(
        (loc) => loc.city !== newLocation.city
      ).slice(0, 4),
    ];
    setRecentLocations(updatedRecent);
    localStorage.setItem("farm2home_recent_locations", JSON.stringify(updatedRecent));

    setLocation(newLocation);
  };

  const handleUseCurrentLocation = async () => {
    await detectCurrentLocation();
  };

  const getAddressIcon = (type: string) => {
    switch (type) {
      case "home":
        return Home;
      case "work":
        return Briefcase;
      default:
        return MapPinned;
    }
  };

  if (!isLocationModalOpen) return null;

  return (
    <AnimatePresence>
      {/* Backdrop */}
      <motion.div
        key="location-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={closeLocationModal}
        className="fixed inset-0 bg-black/50 z-50"
      />

      {/* Mobile: Bottom Sheet */}
      <motion.div
        key="location-mobile-sheet"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="md:hidden fixed bottom-0 left-0 right-0 bg-card rounded-t-3xl z-50 max-h-[90vh] overflow-hidden flex flex-col"
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-2">
          <div className="w-10 h-1 rounded-full bg-muted-foreground/30" />
        </div>

        {/* Header */}
        <div className="px-4 pb-3 border-b border-border">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">Select Location</h2>
            <button onClick={closeLocationModal} className="p-1">
              <X className="h-5 w-5 text-muted-foreground" />
            </button>
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              ref={searchInputRef}
              type="text"
              placeholder="Search for area, street name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-10 h-11"
            />
            {searchQuery && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setSearchResults([]);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2"
              >
                <X className="h-4 w-4 text-muted-foreground" />
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto pb-6">
          {/* Current Location Button */}
          <button
            onClick={handleUseCurrentLocation}
            disabled={isLocating}
            className="w-full flex items-center gap-3 px-4 py-4 hover:bg-muted/50 transition-colors border-b border-border"
          >
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              {isLocating ? (
                <Loader2 className="h-5 w-5 text-primary animate-spin" />
              ) : (
                <Navigation className="h-5 w-5 text-primary" />
              )}
            </div>
            <div className="flex-1 text-left">
              <p className="font-medium text-primary">Use Current Location</p>
              <p className="text-sm text-muted-foreground">Using GPS</p>
            </div>
            <ChevronRight className="h-5 w-5 text-muted-foreground" />
          </button>

          {/* Search Results */}
          {isSearching && (
            <div className="px-4 py-8 text-center">
              <Loader2 className="h-6 w-6 text-primary animate-spin mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Searching...</p>
            </div>
          )}

          {!isSearching && searchResults.length > 0 && (
            <div className="py-2">
              <p className="px-4 py-2 text-xs font-medium text-muted-foreground uppercase">
                Search Results
              </p>
              {searchResults.map((result, index) => (
                <button
                  key={index}
                  onClick={() => handleSelectSearchResult(result)}
                  className="w-full flex items-start gap-3 px-4 py-3 hover:bg-muted/50 transition-colors"
                >
                  <MapPin className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
                  <div className="flex-1 text-left min-w-0">
                    <p className="font-medium text-foreground truncate">
                      {result.shortName}
                    </p>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {result.displayName}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Recent Locations */}
          {!searchQuery && recentLocations.length > 0 && (
            <div className="py-2">
              <p className="px-4 py-2 text-xs font-medium text-muted-foreground uppercase">
                Recent Locations
              </p>
              {recentLocations.map((location, index) => (
                <button
                  key={index}
                  onClick={() => setLocation(location)}
                  className="w-full flex items-start gap-3 px-4 py-3 hover:bg-muted/50 transition-colors"
                >
                  <Clock className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
                  <div className="flex-1 text-left min-w-0">
                    <p className="font-medium text-foreground truncate">
                      {location.shortAddress}
                    </p>
                    <p className="text-sm text-muted-foreground truncate">
                      {location.city}{location.state ? `, ${location.state}` : ''}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Saved Addresses */}
          {!searchQuery && savedAddresses.length > 0 && (
            <div className="py-2">
              <p className="px-4 py-2 text-xs font-medium text-muted-foreground uppercase">
                Saved Addresses
              </p>
              {savedAddresses.map((address) => {
                const Icon = getAddressIcon(address.type);
                return (
                  <button
                    key={address.id}
                    onClick={() => setLocationFromAddress(address)}
                    className="w-full flex items-start gap-3 px-4 py-3 hover:bg-muted/50 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center shrink-0">
                      <Icon className="h-5 w-5 text-foreground" />
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <p className="font-medium text-foreground capitalize">
                        {address.type}
                        {address.label && ` - ${address.label}`}
                      </p>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {address.fullAddress}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Popular Cities */}
          {!searchQuery && (
            <div className="py-2">
              <p className="px-4 py-2 text-xs font-medium text-muted-foreground uppercase">
                Popular Cities
              </p>
              <div className="grid grid-cols-3 gap-2 px-4 py-2">
                {popularCities.map((city) => (
                  <button
                    key={city.name}
                    onClick={() => handleSelectCity(city)}
                    className="flex flex-col items-center gap-2 p-3 rounded-xl bg-secondary/50 hover:bg-secondary transition-colors"
                  >
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Building2 className="h-5 w-5 text-primary" />
                    </div>
                    <span className="text-xs font-medium text-foreground text-center line-clamp-1">
                      {city.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* All Cities */}
          {!searchQuery && (
            <div className="py-2 pb-6">
              <p className="px-4 py-2 text-xs font-medium text-muted-foreground uppercase">
                All Cities
              </p>
              {allCities.map((city) => (
                <button
                  key={city.name}
                  onClick={() => handleSelectCity(city)}
                  className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-muted/50 transition-colors text-left"
                >
                  <MapPin className="h-4 w-4 text-muted-foreground shrink-0" />
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-medium text-foreground">{city.name}</span>
                    <span className="text-xs text-muted-foreground ml-2">{city.state}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </motion.div>

      {/* Desktop: Centered Modal */}
      <motion.div
        key="location-desktop-modal"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="hidden md:flex fixed inset-0 items-center justify-center z-50 pointer-events-none"
      >
        <div className="w-full max-w-md bg-card rounded-2xl shadow-xl max-h-[80vh] overflow-hidden flex flex-col pointer-events-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Select Delivery Location</h2>
            <button onClick={closeLocationModal} className="p-1 hover:bg-muted rounded-lg transition-colors">
              <X className="h-5 w-5 text-muted-foreground" />
            </button>
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search for area, street name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-10 h-11"
            />
            {searchQuery && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setSearchResults([]);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2"
              >
                <X className="h-4 w-4 text-muted-foreground" />
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Current Location Button */}
          <button
            onClick={handleUseCurrentLocation}
            disabled={isLocating}
            className="w-full flex items-center gap-3 px-6 py-4 hover:bg-muted/50 transition-colors border-b border-border"
          >
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              {isLocating ? (
                <Loader2 className="h-5 w-5 text-primary animate-spin" />
              ) : (
                <Navigation className="h-5 w-5 text-primary" />
              )}
            </div>
            <div className="flex-1 text-left">
              <p className="font-medium text-primary">Use Current Location</p>
              <p className="text-sm text-muted-foreground">Using GPS</p>
            </div>
            <ChevronRight className="h-5 w-5 text-muted-foreground" />
          </button>

          {/* Search Results */}
          {isSearching && (
            <div className="px-6 py-8 text-center">
              <Loader2 className="h-6 w-6 text-primary animate-spin mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Searching...</p>
            </div>
          )}

          {!isSearching && searchResults.length > 0 && (
            <div className="py-2">
              <p className="px-6 py-2 text-xs font-medium text-muted-foreground uppercase">
                Search Results
              </p>
              {searchResults.map((result, index) => (
                <button
                  key={index}
                  onClick={() => handleSelectSearchResult(result)}
                  className="w-full flex items-start gap-3 px-6 py-3 hover:bg-muted/50 transition-colors"
                >
                  <MapPin className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
                  <div className="flex-1 text-left min-w-0">
                    <p className="font-medium text-foreground truncate">
                      {result.shortName}
                    </p>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {result.displayName}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Recent Locations */}
          {!searchQuery && recentLocations.length > 0 && (
            <div className="py-2">
              <p className="px-6 py-2 text-xs font-medium text-muted-foreground uppercase">
                Recent Locations
              </p>
              {recentLocations.map((location, index) => (
                <button
                  key={index}
                  onClick={() => setLocation(location)}
                  className="w-full flex items-start gap-3 px-6 py-3 hover:bg-muted/50 transition-colors"
                >
                  <Clock className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
                  <div className="flex-1 text-left min-w-0">
                    <p className="font-medium text-foreground truncate">
                      {location.shortAddress}
                    </p>
                    <p className="text-sm text-muted-foreground truncate">
                      {location.city}{location.state ? `, ${location.state}` : ''}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Saved Addresses */}
          {!searchQuery && savedAddresses.length > 0 && (
            <div className="py-2">
              <p className="px-6 py-2 text-xs font-medium text-muted-foreground uppercase">
                Saved Addresses
              </p>
              {savedAddresses.map((address) => {
                const Icon = getAddressIcon(address.type);
                return (
                  <button
                    key={address.id}
                    onClick={() => setLocationFromAddress(address)}
                    className="w-full flex items-start gap-3 px-6 py-3 hover:bg-muted/50 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center shrink-0">
                      <Icon className="h-5 w-5 text-foreground" />
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <p className="font-medium text-foreground capitalize">
                        {address.type}
                        {address.label && ` - ${address.label}`}
                      </p>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {address.fullAddress}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Popular Cities */}
          {!searchQuery && (
            <div className="py-2">
              <p className="px-6 py-2 text-xs font-medium text-muted-foreground uppercase">
                Popular Cities
              </p>
              <div className="grid grid-cols-3 gap-2 px-6 py-2">
                {popularCities.map((city) => (
                  <button
                    key={city.name}
                    onClick={() => handleSelectCity(city)}
                    className="flex flex-col items-center gap-2 p-3 rounded-xl bg-secondary/50 hover:bg-secondary transition-colors"
                  >
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Building2 className="h-5 w-5 text-primary" />
                    </div>
                    <span className="text-xs font-medium text-foreground text-center line-clamp-1">
                      {city.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* All Cities */}
          {!searchQuery && (
            <div className="py-2 pb-6">
              <p className="px-6 py-2 text-xs font-medium text-muted-foreground uppercase">
                All Cities
              </p>
              {allCities.map((city) => (
                <button
                  key={city.name}
                  onClick={() => handleSelectCity(city)}
                  className="w-full flex items-center gap-3 px-6 py-2.5 hover:bg-muted/50 transition-colors text-left"
                >
                  <MapPin className="h-4 w-4 text-muted-foreground shrink-0" />
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-medium text-foreground">{city.name}</span>
                    <span className="text-xs text-muted-foreground ml-2">{city.state}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

/**
 * Location Button - Display in header
 */
export function LocationButton({ className }: { className?: string }) {
  const { currentLocation, openLocationModal, isLocating } = useLocation();

  return (
    <button
      onClick={openLocationModal}
      className={cn(
        "flex items-center gap-1.5 text-sm hover:text-foreground transition-colors group",
        currentLocation ? "text-foreground" : "text-muted-foreground",
        className
      )}
    >
      {isLocating ? (
        <Loader2 className="h-4 w-4 text-primary animate-spin shrink-0" />
      ) : (
        <MapPin className="h-4 w-4 text-primary shrink-0" />
      )}
      <span className="max-w-[120px] md:max-w-[150px] truncate">
        {currentLocation?.shortAddress || "Select Location"}
      </span>
      <ChevronDown className="h-3.5 w-3.5 text-muted-foreground group-hover:text-foreground transition-colors shrink-0" />
    </button>
  );
}
