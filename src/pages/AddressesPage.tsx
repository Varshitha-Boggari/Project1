/**
 * AddressesPage
 * Manage delivery addresses like Amazon/Flipkart
 */

import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MapPin, 
  Plus, 
  Edit2, 
  Trash2, 
  Home, 
  Briefcase, 
  MapPinned,
  Check,
  ChevronLeft,
  Phone,
  User,
  Building,
  Navigation,
  Loader2,
  AlertCircle,
  Star,
  Map
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useLocation } from '@/contexts/LocationContext';
import { MapPicker } from '@/components/location/MapPicker';
import { lookupPincode } from '@/services/pincode';
import {
  Address,
  AddressInput,
  getAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  formatAddressLine,
} from '@/services/addresses';

// Indian states list
const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'
];

const AddressesPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { currentLocation } = useLocation();
  
  // State
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [useCurrentLocation, setUseCurrentLocation] = useState(false);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [isPincodeLookup, setIsPincodeLookup] = useState(false);
  const [pincodeAreas, setPincodeAreas] = useState<string[]>([]);
  
  // Form state
  const [formData, setFormData] = useState<AddressInput>({
    label: '',
    full_name: '',
    phone: '',
    flat_house: '',
    street_area: '',
    landmark: '',
    city: '',
    state: '',
    pincode: '',
    country: 'India',
    address_type: 'home',
    delivery_instructions: '',
  });
  
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/auth', { state: { from: '/addresses' } });
    }
  }, [isAuthenticated, authLoading, navigate]);

  // Fetch addresses
  const fetchAddresses = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await getAddresses();
      setAddresses(data);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to load addresses',
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchAddresses();
    }
  }, [isAuthenticated, fetchAddresses]);

  // Pre-fill user info
  useEffect(() => {
    if (user && showForm && !editingAddress) {
      setFormData(prev => ({
        ...prev,
        full_name: user.username || '',
        phone: user.phone || '',
      }));
    }
  }, [user, showForm, editingAddress]);

  // Reset form
  const resetForm = () => {
    setFormData({
      label: '',
      full_name: user?.username || '',
      phone: user?.phone || '',
      flat_house: '',
      street_area: '',
      landmark: '',
      city: '',
      state: '',
      pincode: '',
      country: 'India',
      address_type: 'home',
      delivery_instructions: '',
    });
    setFormErrors({});
    setEditingAddress(null);
    setUseCurrentLocation(false);
  };

  // Open add form
  const handleAddNew = () => {
    resetForm();
    setShowForm(true);
  };

  // Open edit form
  const handleEdit = (address: Address) => {
    setEditingAddress(address);
    setFormData({
      label: address.label,
      full_name: address.full_name || '',
      phone: address.phone || '',
      flat_house: address.flat_house,
      street_area: address.street_area,
      landmark: address.landmark || '',
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      country: address.country,
      address_type: address.address_type,
      delivery_instructions: address.delivery_instructions || '',
      latitude: address.latitude || undefined,
      longitude: address.longitude || undefined,
    });
    setFormErrors({});
    setShowForm(true);
  };

  // Detect current GPS location and auto-fill form
  const handleUseCurrentLocation = async () => {
    if (!navigator.geolocation) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Geolocation is not supported by your browser',
      });
      return;
    }

    setIsDetectingLocation(true);
    let bestPosition: GeolocationPosition | null = null;
    let watchId: number;

    // Use watchPosition for better accuracy
    watchId = navigator.geolocation.watchPosition(
      async (position) => {
        // Keep the most accurate reading
        if (!bestPosition || position.coords.accuracy < bestPosition.coords.accuracy) {
          bestPosition = position;
        }

        // If accuracy is good enough (< 100m), use it
        if (position.coords.accuracy < 100) {
          navigator.geolocation.clearWatch(watchId);
          await processGPSPosition(bestPosition);
        }
      },
      (error) => {
        navigator.geolocation.clearWatch(watchId);
        // Use best position if we have one
        if (bestPosition) {
          processGPSPosition(bestPosition);
        } else {
          setIsDetectingLocation(false);
          toast({
            variant: 'destructive',
            title: 'Location access denied',
            description: 'Please enable location access or use "Pick on Map"',
          });
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );

    // Fallback: after 6 seconds, use best reading
    setTimeout(() => {
      navigator.geolocation.clearWatch(watchId);
      if (bestPosition && isDetectingLocation) {
        processGPSPosition(bestPosition);
      }
    }, 6000);
  };

  // Process GPS position and reverse geocode
  const processGPSPosition = async (position: GeolocationPosition) => {
    try {
      const { latitude, longitude } = position.coords;
      
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`,
        { headers: { 'Accept-Language': 'en' } }
      );
      
      if (response.ok) {
        const data = await response.json();
        const addr = data.address || {};
        
        setFormData(prev => ({
          ...prev,
          street_area: [addr.road, addr.neighbourhood, addr.suburb].filter(Boolean).join(', ') || '',
          city: addr.city || addr.town || addr.village || addr.county || '',
          state: addr.state || '',
          pincode: addr.postcode || '',
          latitude,
          longitude,
        }));
        
        setUseCurrentLocation(true);
        toast({
          title: 'Location detected',
          description: 'Please verify and complete the address',
        });
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to get address. Try "Pick on Map" instead.',
      });
    } finally {
      setIsDetectingLocation(false);
    }
  };

  // Handle map picker confirm
  const handleMapConfirm = (location: {
    latitude: number;
    longitude: number;
    address: string;
    city: string;
    state: string;
    pincode: string;
    locality: string;
  }) => {
    setFormData(prev => ({
      ...prev,
      street_area: location.locality || '',
      city: location.city || '',
      state: location.state || '',
      pincode: location.pincode || '',
      latitude: location.latitude,
      longitude: location.longitude,
    }));
    
    setUseCurrentLocation(true);
    toast({
      title: 'Location selected',
      description: 'Please verify and complete the address details',
    });
  };

  // Pincode auto-fill
  const handlePincodeChange = async (pincode: string) => {
    // Only allow digits
    const cleanPincode = pincode.replace(/\D/g, '').slice(0, 6);
    setFormData(prev => ({ ...prev, pincode: cleanPincode }));
    
    // Auto-fill when 6 digits entered
    if (cleanPincode.length === 6) {
      setIsPincodeLookup(true);
      try {
        const info = await lookupPincode(cleanPincode);
        if (info) {
          setFormData(prev => ({
            ...prev,
            city: info.city || prev.city,
            state: info.state || prev.state,
          }));
          
          // Store available areas
          const areas = info.postOffices.map(po => po.name).filter(Boolean);
          setPincodeAreas(areas);
          
          toast({
            title: 'Pincode verified',
            description: `${info.city}, ${info.state}`,
          });
        } else {
          toast({
            variant: 'destructive',
            title: 'Invalid pincode',
            description: 'Please enter a valid 6-digit pincode',
          });
        }
      } catch (error) {
        console.error('Pincode lookup failed:', error);
      } finally {
        setIsPincodeLookup(false);
      }
    } else {
      setPincodeAreas([]);
    }
  };

  // Validate form
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    
    if (!formData.label.trim()) {
      errors.label = 'Address label is required';
    }
    if (!formData.flat_house.trim()) {
      errors.flat_house = 'Flat/House number is required';
    }
    if (!formData.street_area.trim()) {
      errors.street_area = 'Street/Area is required';
    }
    if (!formData.city.trim()) {
      errors.city = 'City is required';
    }
    if (!formData.state.trim()) {
      errors.state = 'State is required';
    }
    if (!formData.pincode.trim()) {
      errors.pincode = 'Pincode is required';
    } else if (!/^\d{6}$/.test(formData.pincode)) {
      errors.pincode = 'Enter a valid 6-digit pincode';
    }
    if (formData.phone && !/^[6-9]\d{9}$/.test(formData.phone)) {
      errors.phone = 'Enter a valid 10-digit phone number';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Submit form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast({
        variant: 'destructive',
        title: 'Validation Error',
        description: 'Please fill all required fields correctly',
      });
      return;
    }
    
    setIsSaving(true);
    
    try {
      if (editingAddress) {
        await updateAddress(editingAddress.id, formData);
        toast({
          title: 'Address Updated',
          description: 'Your address has been updated successfully',
        });
      } else {
        await createAddress(formData);
        toast({
          title: 'Address Added',
          description: 'Your new address has been saved',
        });
      }
      
      setShowForm(false);
      resetForm();
      await fetchAddresses();
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.response?.data?.message || 'Failed to save address',
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Delete address
  const handleDelete = async (id: string) => {
    try {
      await deleteAddress(id);
      toast({
        title: 'Address Deleted',
        description: 'The address has been removed',
      });
      setDeleteConfirm(null);
      await fetchAddresses();
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to delete address',
      });
    }
  };

  // Set as default
  const handleSetDefault = async (id: string) => {
    try {
      await setDefaultAddress(id);
      toast({
        title: 'Default Address',
        description: 'Default address has been updated',
      });
      await fetchAddresses();
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to set default address',
      });
    }
  };

  // Get address type icon
  const getAddressTypeIcon = (type: string) => {
    switch (type) {
      case 'home':
        return <Home className="h-4 w-4" />;
      case 'work':
        return <Briefcase className="h-4 w-4" />;
      default:
        return <MapPinned className="h-4 w-4" />;
    }
  };

  // Loading state
  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-green-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="container max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="shrink-0"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
              Saved Addresses
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {addresses.length} {addresses.length === 1 ? 'address' : 'addresses'} saved
            </p>
          </div>
        </div>
      </div>

      <div className="container max-w-4xl mx-auto px-4 py-6">
        {/* Add New Address Button */}
        {!showForm && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
          >
            <Button
              onClick={handleAddNew}
              className="w-full md:w-auto bg-green-600 hover:bg-green-700 text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add New Address
            </Button>
          </motion.div>
        )}

        {/* Address Form */}
        <AnimatePresence mode="wait">
          {showForm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-6"
            >
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 md:p-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  {editingAddress ? 'Edit Address' : 'Add New Address'}
                </h2>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Location Buttons */}
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowMapPicker(true)}
                      className="flex-1 justify-center gap-2 border-green-600 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20"
                    >
                      <Map className="h-4 w-4" />
                      Pick on Map
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleUseCurrentLocation}
                      disabled={isDetectingLocation}
                      className="flex-1 justify-center gap-2 border-blue-600 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                    >
                      {isDetectingLocation ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Navigation className="h-4 w-4" />
                      )}
                      {isDetectingLocation ? 'Detecting...' : 'Current Location'}
                    </Button>
                  </div>

                  {useCurrentLocation && (
                    <div className="flex items-center gap-2 text-sm text-green-600 bg-green-50 dark:bg-green-900/20 p-2 rounded-lg">
                      <Check className="h-4 w-4" />
                      <span>Location selected - please verify details below</span>
                    </div>
                  )}

                  {/* Address Type */}
                  <div>
                    <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Address Type
                    </Label>
                    <div className="flex gap-2 mt-2">
                      {(['home', 'work', 'other'] as const).map((type) => (
                        <Button
                          key={type}
                          type="button"
                          variant={formData.address_type === type ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setFormData(prev => ({ ...prev, address_type: type }))}
                          className={formData.address_type === type ? 'bg-green-600 hover:bg-green-700' : ''}
                        >
                          {type === 'home' && <Home className="h-4 w-4 mr-1" />}
                          {type === 'work' && <Briefcase className="h-4 w-4 mr-1" />}
                          {type === 'other' && <MapPinned className="h-4 w-4 mr-1" />}
                          {type.charAt(0).toUpperCase() + type.slice(1)}
                        </Button>
                      ))}
                    </div>
                  </div>

                  {/* Address Label */}
                  <div>
                    <Label htmlFor="label" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Address Label *
                    </Label>
                    <Input
                      id="label"
                      placeholder="e.g., Home, Office, Mom's House"
                      value={formData.label}
                      onChange={(e) => setFormData(prev => ({ ...prev, label: e.target.value }))}
                      className={formErrors.label ? 'border-red-500' : ''}
                    />
                    {formErrors.label && (
                      <p className="text-xs text-red-500 mt-1">{formErrors.label}</p>
                    )}
                  </div>

                  {/* Contact Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="full_name" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Full Name
                      </Label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                          id="full_name"
                          placeholder="Recipient's name"
                          value={formData.full_name}
                          onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
                          className="pl-10"
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="phone" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Phone Number
                      </Label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                          id="phone"
                          placeholder="10-digit mobile number"
                          value={formData.phone}
                          onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                          className={`pl-10 ${formErrors.phone ? 'border-red-500' : ''}`}
                        />
                      </div>
                      {formErrors.phone && (
                        <p className="text-xs text-red-500 mt-1">{formErrors.phone}</p>
                      )}
                    </div>
                  </div>

                  {/* Address Details */}
                  <div>
                    <Label htmlFor="flat_house" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Flat/House No., Building *
                    </Label>
                    <div className="relative">
                      <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input
                        id="flat_house"
                        placeholder="e.g., Flat 101, Tower A, Green Valley Apartments"
                        value={formData.flat_house}
                        onChange={(e) => setFormData(prev => ({ ...prev, flat_house: e.target.value }))}
                        className={`pl-10 ${formErrors.flat_house ? 'border-red-500' : ''}`}
                      />
                    </div>
                    {formErrors.flat_house && (
                      <p className="text-xs text-red-500 mt-1">{formErrors.flat_house}</p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="street_area" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Street, Area, Sector *
                    </Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input
                        id="street_area"
                        placeholder="e.g., MG Road, Sector 18"
                        value={formData.street_area}
                        onChange={(e) => setFormData(prev => ({ ...prev, street_area: e.target.value }))}
                        className={`pl-10 ${formErrors.street_area ? 'border-red-500' : ''}`}
                      />
                    </div>
                    {formErrors.street_area && (
                      <p className="text-xs text-red-500 mt-1">{formErrors.street_area}</p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="landmark" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Landmark (Optional)
                    </Label>
                    <Input
                      id="landmark"
                      placeholder="e.g., Near City Mall, Opposite Metro Station"
                      value={formData.landmark}
                      onChange={(e) => setFormData(prev => ({ ...prev, landmark: e.target.value }))}
                    />
                  </div>

                  {/* City, State, Pincode */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="city" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        City *
                      </Label>
                      <Input
                        id="city"
                        placeholder="City"
                        value={formData.city}
                        onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
                        className={formErrors.city ? 'border-red-500' : ''}
                      />
                      {formErrors.city && (
                        <p className="text-xs text-red-500 mt-1">{formErrors.city}</p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="state" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        State *
                      </Label>
                      <select
                        id="state"
                        value={formData.state}
                        onChange={(e) => setFormData(prev => ({ ...prev, state: e.target.value }))}
                        className={`w-full h-10 px-3 rounded-md border bg-white dark:bg-gray-800 text-gray-900 dark:text-white ${
                          formErrors.state ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                        }`}
                      >
                        <option value="">Select State</option>
                        {INDIAN_STATES.map((state) => (
                          <option key={state} value={state}>
                            {state}
                          </option>
                        ))}
                      </select>
                      {formErrors.state && (
                        <p className="text-xs text-red-500 mt-1">{formErrors.state}</p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="pincode" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Pincode *
                      </Label>
                      <div className="relative">
                        <Input
                          id="pincode"
                          placeholder="6-digit pincode"
                          value={formData.pincode}
                          onChange={(e) => handlePincodeChange(e.target.value)}
                          className={formErrors.pincode ? 'border-red-500 pr-8' : 'pr-8'}
                        />
                        {isPincodeLookup && (
                          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-green-600" />
                        )}
                        {!isPincodeLookup && formData.pincode.length === 6 && formData.city && (
                          <Check className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-green-600" />
                        )}
                      </div>
                      {formErrors.pincode && (
                        <p className="text-xs text-red-500 mt-1">{formErrors.pincode}</p>
                      )}
                      {pincodeAreas.length > 0 && (
                        <p className="text-xs text-green-600 mt-1">
                          Areas: {pincodeAreas.slice(0, 3).join(', ')}{pincodeAreas.length > 3 ? ` +${pincodeAreas.length - 3} more` : ''}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Delivery Instructions */}
                  <div>
                    <Label htmlFor="delivery_instructions" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Delivery Instructions (Optional)
                    </Label>
                    <Textarea
                      id="delivery_instructions"
                      placeholder="e.g., Ring the doorbell twice, Leave at door if not available"
                      value={formData.delivery_instructions}
                      onChange={(e) => setFormData(prev => ({ ...prev, delivery_instructions: e.target.value }))}
                      rows={2}
                    />
                  </div>

                  {/* Form Actions */}
                  <div className="flex gap-3 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowForm(false);
                        resetForm();
                      }}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={isSaving}
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                    >
                      {isSaving ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Check className="h-4 w-4 mr-2" />
                          {editingAddress ? 'Update Address' : 'Save Address'}
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Addresses List */}
        {!showForm && addresses.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12"
          >
            <div className="w-20 h-20 mx-auto mb-4 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center">
              <MapPin className="h-10 w-10 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              No saved addresses
            </h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6">
              Add your first delivery address to get started
            </p>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {addresses.map((address, index) => (
              <motion.div
                key={address.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className={`bg-white dark:bg-gray-800 rounded-xl border ${
                  address.is_default 
                    ? 'border-green-500 ring-1 ring-green-500' 
                    : 'border-gray-200 dark:border-gray-700'
                } p-4 relative`}
              >
                {/* Default Badge */}
                {address.is_default && (
                  <div className="absolute top-3 right-3 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-1 rounded text-xs font-medium flex items-center gap-1">
                    <Star className="h-3 w-3 fill-current" />
                    Default
                  </div>
                )}

                {/* Address Type & Label */}
                <div className="flex items-center gap-2 mb-2">
                  <span className={`p-1.5 rounded ${
                    address.address_type === 'home' 
                      ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
                      : address.address_type === 'work'
                      ? 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400'
                      : 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400'
                  }`}>
                    {getAddressTypeIcon(address.address_type)}
                  </span>
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    {address.label}
                  </h3>
                  <span className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                    ({address.address_type})
                  </span>
                </div>

                {/* Full Name */}
                {address.full_name && (
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-200 mb-1">
                    {address.full_name}
                  </p>
                )}

                {/* Address Line */}
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                  {formatAddressLine(address)}
                </p>

                {/* Phone */}
                {address.phone && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
                    <Phone className="h-3 w-3 inline mr-1" />
                    {address.phone}
                  </p>
                )}

                {/* Delivery Instructions */}
                {address.delivery_instructions && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 italic mb-3 bg-gray-50 dark:bg-gray-700/50 p-2 rounded">
                    📝 {address.delivery_instructions}
                  </p>
                )}

                {/* Actions */}
                <div className="flex items-center gap-2 pt-2 border-t border-gray-100 dark:border-gray-700">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEdit(address)}
                    className="text-gray-600 hover:text-green-600 dark:text-gray-400"
                  >
                    <Edit2 className="h-4 w-4 mr-1" />
                    Edit
                  </Button>
                  
                  {!address.is_default && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleSetDefault(address.id)}
                      className="text-gray-600 hover:text-green-600 dark:text-gray-400"
                    >
                      <Star className="h-4 w-4 mr-1" />
                      Set as Default
                    </Button>
                  )}
                  
                  {deleteConfirm === address.id ? (
                    <div className="flex items-center gap-2 ml-auto">
                      <span className="text-xs text-red-600 dark:text-red-400">Delete?</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(address.id)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                      >
                        Yes
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteConfirm(null)}
                        className="text-gray-600"
                      >
                        No
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteConfirm(address.id)}
                      className="text-gray-600 hover:text-red-600 dark:text-gray-400 ml-auto"
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      Delete
                    </Button>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Map Picker Modal */}
      <AnimatePresence>
        {showMapPicker && (
          <MapPicker
            isOpen={showMapPicker}
            onClose={() => setShowMapPicker(false)}
            onConfirm={handleMapConfirm}
            initialLat={formData.latitude}
            initialLng={formData.longitude}
            title="Select Delivery Location"
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default AddressesPage;
