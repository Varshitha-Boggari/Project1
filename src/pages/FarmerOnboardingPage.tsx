/**
 * FarmerOnboardingPage
 * Multi-step form for farm setup.
 * - First visit (no farmer record): creates a new farmer profile
 * - Subsequent visits: loads existing data and allows updates
 * Mobile-first responsive design
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Leaf, MapPin, Sprout, Award, ChevronRight, ChevronLeft,
  Loader2, Check, Tractor, TreePine, ArrowLeft,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { onboardFarmer, updateFarmerProfile, getFarmerProfile, FarmerOnboardingData } from '@/services/farmer';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Delhi',
];

const SPECIALIZATIONS = [
  'Vegetables', 'Fruits', 'Grains', 'Pulses', 'Dairy', 'Spices',
  'Herbs', 'Flowers', 'Honey', 'Nuts', 'Oils', 'Organic Produce',
];

const FARM_SIZES = [
  'Less than 1 acre', '1-5 acres', '5-10 acres', '10-25 acres', '25-50 acres', '50+ acres',
];

const steps = [
  { id: 1, title: 'Farm Details', icon: Tractor },
  { id: 2, title: 'Location', icon: MapPin },
  { id: 3, title: 'Specialization', icon: Sprout },
];

export default function FarmerOnboardingPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading: authLoading, refreshUser } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isEditMode, setIsEditMode] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState<FarmerOnboardingData>({
    farm_name: '',
    farm_description: '',
    farm_size: '',
    farm_address: '',
    city: '',
    state: '',
    pincode: '',
    specializations: [],
    certifications: [],
    years_of_experience: undefined,
    is_organic: false,
    upi_id: '',
  });

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/auth');
    }
  }, [isAuthenticated, authLoading, navigate]);

  // Load existing farmer profile if available
  useEffect(() => {
    const loadProfile = async () => {
      if (!isAuthenticated || authLoading) return;

      // Only try to load if user is already a farmer
      if (user?.role === 'farmer') {
        try {
          const response = await getFarmerProfile();
          if (response.success && response.data?.farmer) {
            const f = response.data.farmer;
            setFormData({
              farm_name: f.farm_name || '',
              farm_description: f.farm_description || '',
              farm_size: f.farm_size || '',
              farm_address: f.farm_address || '',
              city: f.city || '',
              state: f.state || '',
              pincode: f.pincode || '',
              specializations: f.specializations || [],
              certifications: f.certifications || [],
              years_of_experience: f.years_of_experience ?? undefined,
              is_organic: f.is_organic || false,
              upi_id: f.upi_id || '',
            });
            setIsEditMode(true);
          }
        } catch {
          // No profile found — stay in create mode
        }
      }
      setIsLoadingProfile(false);
    };

    loadProfile();
  }, [isAuthenticated, authLoading, user?.role]);

  const updateField = (field: string, value: unknown) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setErrors(prev => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const toggleSpecialization = (spec: string) => {
    setFormData(prev => ({
      ...prev,
      specializations: prev.specializations?.includes(spec)
        ? prev.specializations.filter(s => s !== spec)
        : [...(prev.specializations || []), spec],
    }));
  };

  // ============================================
  // VALIDATION
  // ============================================

  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {};

    if (step === 1) {
      if (!formData.farm_name.trim()) newErrors.farm_name = 'Farm name is required';
      if (formData.farm_name.trim().length < 2) newErrors.farm_name = 'Farm name must be at least 2 characters';
    }

    if (step === 2) {
      if (!formData.city.trim()) newErrors.city = 'City is required';
      if (!formData.state.trim()) newErrors.state = 'State is required';
      if (!formData.pincode.trim()) newErrors.pincode = 'Pincode is required';
      else if (!/^\d{6}$/.test(formData.pincode)) newErrors.pincode = 'Enter a valid 6-digit pincode';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, 3));
    }
  };

  const handleBack = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return;

    setIsSubmitting(true);
    try {
      if (isEditMode) {
        // Update existing profile
        const response = await updateFarmerProfile(formData);
        if (response.success) {
          toast.success('Farm profile updated!', {
            description: 'Your farm details have been saved successfully.',
          });
          navigate('/profile');
        } else {
          toast.error('Update failed', { description: response.message });
        }
      } else {
        // Create new profile
        const response = await onboardFarmer(formData);
        if (response.success) {
          toast.success('Welcome to Farm2Home!', {
            description: 'Your farmer profile has been created. Now complete your verification.',
          });
          await refreshUser();
          navigate('/farmer/verification');
        } else {
          toast.error('Onboarding failed', { description: response.message });
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Something went wrong';
      toast.error('Error', { description: message });
    } finally {
      setIsSubmitting(false);
    }
  };

  // ============================================
  // RENDER
  // ============================================

  // Loading state while checking for existing profile
  if (isLoadingProfile) {
    return (
      <div className="min-h-screen bg-background">
        <div className="bg-card border-b border-border">
          <div className="container mx-auto px-3 sm:px-4 py-3 sm:py-4">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <Skeleton className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-28 sm:w-36" />
                <Skeleton className="h-3 w-48 sm:w-64" />
              </div>
            </div>
          </div>
        </div>
        <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6 max-w-2xl">
          <div className="flex items-center justify-between mb-5 sm:mb-8">
            {[1, 2, 3].map(i => (
              <div key={i} className="flex items-center flex-1">
                <div className="flex flex-col items-center">
                  <Skeleton className="w-8 h-8 sm:w-10 sm:h-10 rounded-full" />
                  <Skeleton className="h-3 w-14 mt-1.5" />
                </div>
                {i < 3 && <div className="flex-1 h-0.5 mx-1.5 sm:mx-2 mb-5 bg-muted" />}
              </div>
            ))}
          </div>
          <Card className="p-4 sm:p-6 space-y-4">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-card border-b border-border">
        <div className="container mx-auto px-3 sm:px-4 py-3 sm:py-4">
          <div className="flex items-center gap-2.5 sm:gap-3">
            {isEditMode && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(-1)}
                className="shrink-0 -ml-1 w-8 h-8 sm:w-9 sm:h-9"
              >
                <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
              </Button>
            )}
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-primary flex items-center justify-center shrink-0">
              <Leaf className="h-5 w-5 sm:h-6 sm:w-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-foreground">
                {isEditMode ? 'Edit Farm Details' : 'Farm Setup'}
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground">
                {isEditMode
                  ? 'Update your farm profile information'
                  : 'Complete your farm profile to start selling'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6 max-w-2xl">
        {/* Progress Steps */}
        <div className="flex items-center justify-between mb-5 sm:mb-8">
          {steps.map((step, index) => (
            <div key={step.id} className="flex items-center flex-1">
              <div
                className="flex flex-col items-center cursor-pointer"
                onClick={() => {
                  // Allow jumping to any step in edit mode
                  if (isEditMode) {
                    setCurrentStep(step.id);
                  }
                }}
              >
                <div
                  className={cn(
                    'w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all',
                    currentStep > step.id
                      ? 'bg-primary text-primary-foreground'
                      : currentStep === step.id
                      ? 'bg-primary text-primary-foreground ring-2 sm:ring-4 ring-primary/20'
                      : 'bg-muted text-muted-foreground',
                    isEditMode && 'cursor-pointer hover:ring-2 hover:ring-primary/30'
                  )}
                >
                  {currentStep > step.id ? (
                    <Check className="h-4 w-4 sm:h-5 sm:w-5" />
                  ) : (
                    <step.icon className="h-4 w-4 sm:h-5 sm:w-5" />
                  )}
                </div>
                <span className={cn(
                  'text-[10px] sm:text-xs mt-1 sm:mt-1.5 font-medium',
                  currentStep >= step.id ? 'text-primary' : 'text-muted-foreground'
                )}>
                  {step.title}
                </span>
              </div>
              {index < steps.length - 1 && (
                <div className={cn(
                  'flex-1 h-0.5 mx-1.5 sm:mx-2 mb-5 transition-colors',
                  currentStep > step.id ? 'bg-primary' : 'bg-muted'
                )} />
              )}
            </div>
          ))}
        </div>

        {/* Form Steps */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            <Card className="p-4 sm:p-6">
              {/* STEP 1: Farm Details */}
              {currentStep === 1 && (
                <div className="space-y-4 sm:space-y-5">
                  <div className="flex items-center gap-2 mb-1 sm:mb-2">
                    <Tractor className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                    <h2 className="text-base sm:text-lg font-semibold text-foreground">Tell us about your farm</h2>
                  </div>

                  <div className="space-y-1.5 sm:space-y-2">
                    <Label htmlFor="farm_name" className="text-xs sm:text-sm">Farm Name *</Label>
                    <Input
                      id="farm_name"
                      placeholder="e.g. Green Valley Farm"
                      value={formData.farm_name}
                      onChange={(e) => updateField('farm_name', e.target.value)}
                      className={cn(errors.farm_name && 'border-destructive')}
                    />
                    {errors.farm_name && <p className="text-xs sm:text-sm text-destructive">{errors.farm_name}</p>}
                  </div>

                  <div className="space-y-1.5 sm:space-y-2">
                    <Label htmlFor="farm_description" className="text-xs sm:text-sm">Description</Label>
                    <Textarea
                      id="farm_description"
                      placeholder="Tell customers about your farm, what makes it special..."
                      value={formData.farm_description || ''}
                      onChange={(e) => updateField('farm_description', e.target.value)}
                      rows={2}
                    />
                  </div>

                  <div className="space-y-1.5 sm:space-y-2">
                    <Label className="text-xs sm:text-sm">Farm Size</Label>
                    <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                      {FARM_SIZES.map(size => (
                        <button
                          key={size}
                          type="button"
                          onClick={() => updateField('farm_size', size)}
                          className={cn(
                            'p-2 sm:p-2.5 rounded-lg border text-xs sm:text-sm text-left transition-all',
                            formData.farm_size === size
                              ? 'border-primary bg-primary/5 text-primary font-medium'
                              : 'border-border text-foreground hover:border-primary/50'
                          )}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5 sm:space-y-2">
                    <Label htmlFor="years_of_experience" className="text-xs sm:text-sm">Years of Farming Experience</Label>
                    <Input
                      id="years_of_experience"
                      type="number"
                      placeholder="e.g. 5"
                      min={0}
                      max={100}
                      value={formData.years_of_experience ?? ''}
                      onChange={(e) => updateField('years_of_experience', e.target.value ? parseInt(e.target.value) : undefined)}
                    />
                  </div>
                </div>
              )}

              {/* STEP 2: Location */}
              {currentStep === 2 && (
                <div className="space-y-4 sm:space-y-5">
                  <div className="flex items-center gap-2 mb-1 sm:mb-2">
                    <MapPin className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                    <h2 className="text-base sm:text-lg font-semibold text-foreground">Farm Location</h2>
                  </div>

                  <div className="space-y-1.5 sm:space-y-2">
                    <Label htmlFor="farm_address" className="text-xs sm:text-sm">Farm Address</Label>
                    <Textarea
                      id="farm_address"
                      placeholder="Village/Area, Road/Street..."
                      value={formData.farm_address || ''}
                      onChange={(e) => updateField('farm_address', e.target.value)}
                      rows={2}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:gap-4">
                    <div className="space-y-1.5 sm:space-y-2">
                      <Label htmlFor="city" className="text-xs sm:text-sm">City *</Label>
                      <Input
                        id="city"
                        placeholder="Your city"
                        value={formData.city}
                        onChange={(e) => updateField('city', e.target.value)}
                        className={cn(errors.city && 'border-destructive')}
                      />
                      {errors.city && <p className="text-xs text-destructive">{errors.city}</p>}
                    </div>

                    <div className="space-y-1.5 sm:space-y-2">
                      <Label htmlFor="pincode" className="text-xs sm:text-sm">Pincode *</Label>
                      <Input
                        id="pincode"
                        placeholder="6-digit"
                        maxLength={6}
                        value={formData.pincode}
                        onChange={(e) => updateField('pincode', e.target.value.replace(/\D/g, ''))}
                        className={cn(errors.pincode && 'border-destructive')}
                      />
                      {errors.pincode && <p className="text-xs text-destructive">{errors.pincode}</p>}
                    </div>
                  </div>

                  <div className="space-y-1.5 sm:space-y-2">
                    <Label htmlFor="state" className="text-xs sm:text-sm">State *</Label>
                    <select
                      id="state"
                      value={formData.state}
                      onChange={(e) => updateField('state', e.target.value)}
                      className={cn(
                        'w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
                        errors.state && 'border-destructive'
                      )}
                    >
                      <option value="">Select state</option>
                      {INDIAN_STATES.map(state => (
                        <option key={state} value={state}>{state}</option>
                      ))}
                    </select>
                    {errors.state && <p className="text-xs text-destructive">{errors.state}</p>}
                  </div>

                  <div className="space-y-1.5 sm:space-y-2">
                    <Label htmlFor="upi_id" className="text-xs sm:text-sm">UPI ID (for payments)</Label>
                    <Input
                      id="upi_id"
                      placeholder="yourname@upi"
                      value={formData.upi_id || ''}
                      onChange={(e) => updateField('upi_id', e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">Optional. You can add this later.</p>
                  </div>
                </div>
              )}

              {/* STEP 3: Specialization */}
              {currentStep === 3 && (
                <div className="space-y-4 sm:space-y-5">
                  <div className="flex items-center gap-2 mb-1 sm:mb-2">
                    <Sprout className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                    <h2 className="text-base sm:text-lg font-semibold text-foreground">What do you grow?</h2>
                  </div>

                  <div className="space-y-2 sm:space-y-3">
                    <Label className="text-xs sm:text-sm">Specializations</Label>
                    <div className="flex flex-wrap gap-1.5 sm:gap-2">
                      {SPECIALIZATIONS.map(spec => (
                        <Badge
                          key={spec}
                          variant={formData.specializations?.includes(spec) ? 'default' : 'outline'}
                          className={cn(
                            'cursor-pointer text-xs sm:text-sm py-1 sm:py-1.5 px-2.5 sm:px-3 transition-all',
                            formData.specializations?.includes(spec)
                              ? 'bg-primary hover:bg-primary/90'
                              : 'hover:border-primary/50'
                          )}
                          onClick={() => toggleSpecialization(spec)}
                        >
                          {spec}
                        </Badge>
                      ))}
                    </div>
                    <p className="text-[10px] sm:text-xs text-muted-foreground">Select all that apply</p>
                  </div>

                  <div className="flex items-center justify-between p-3 sm:p-4 rounded-lg border border-border gap-3">
                    <div className="flex items-center gap-2 sm:gap-3">
                      <TreePine className="h-4 w-4 sm:h-5 sm:w-5 text-primary shrink-0" />
                      <div>
                        <p className="font-medium text-sm sm:text-base text-foreground">Organic Farming</p>
                        <p className="text-xs sm:text-sm text-muted-foreground">Do you practice organic farming?</p>
                      </div>
                    </div>
                    <Switch
                      checked={formData.is_organic || false}
                      onCheckedChange={(checked) => updateField('is_organic', checked)}
                    />
                  </div>

                  <div className="space-y-1.5 sm:space-y-2">
                    <Label className="text-xs sm:text-sm">Certifications</Label>
                    <Input
                      placeholder="e.g. FSSAI, NPOP Organic (comma separated)"
                      value={(formData.certifications || []).join(', ')}
                      onChange={(e) => {
                        const certs = e.target.value.split(',').map(c => c.trim()).filter(Boolean);
                        updateField('certifications', certs);
                      }}
                    />
                    <p className="text-[10px] sm:text-xs text-muted-foreground">Optional. Add any farming certifications you have.</p>
                  </div>

                  {/* Summary */}
                  <div className="p-3 sm:p-4 rounded-lg bg-primary/5 border border-primary/20">
                    <h3 className="font-medium text-sm sm:text-base text-primary mb-1.5 sm:mb-2 flex items-center gap-2">
                      <Award className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Profile Summary
                    </h3>
                    <div className="space-y-0.5 sm:space-y-1 text-xs sm:text-sm text-foreground">
                      <p><strong>Farm:</strong> {formData.farm_name}</p>
                      <p><strong>Location:</strong> {formData.city}, {formData.state} - {formData.pincode}</p>
                      {(formData.specializations?.length || 0) > 0 && (
                        <p><strong>Specializations:</strong> {formData.specializations?.join(', ')}</p>
                      )}
                      {formData.is_organic && <p><strong>Type:</strong> Organic</p>}
                    </div>
                  </div>
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex items-center justify-between mt-5 sm:mt-8 pt-3 sm:pt-4 border-t border-border">
                {currentStep > 1 ? (
                  <Button variant="outline" size="sm" onClick={handleBack} className="gap-1.5 sm:gap-2 text-xs sm:text-sm h-9 sm:h-10">
                    <ChevronLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Back
                  </Button>
                ) : (
                  <div />
                )}

                {currentStep < 3 ? (
                  <Button size="sm" onClick={handleNext} className="gap-1.5 sm:gap-2 text-xs sm:text-sm h-9 sm:h-10">
                    Next <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </Button>
                ) : (
                  <Button
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                    variant="hero"
                    size="sm"
                    className="gap-1.5 sm:gap-2 min-w-[140px] sm:min-w-[180px] text-xs sm:text-sm h-9 sm:h-10"
                  >
                    {isSubmitting ? (
                      <Loader2 className="h-4 w-4 sm:h-5 sm:w-5 animate-spin" />
                    ) : isEditMode ? (
                      <>
                        <Check className="h-4 w-4 sm:h-5 sm:w-5" /> Save Changes
                      </>
                    ) : (
                      <>
                        <Check className="h-4 w-4 sm:h-5 sm:w-5" /> Complete Setup
                      </>
                    )}
                  </Button>
                )}
              </div>
            </Card>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
