/**
 * FarmerDashboardPage
 * Main dashboard for farmers - stats, products, orders management
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Package, ShoppingCart, TrendingUp, Star, Plus, Search,
  Eye, Edit2, Trash2, ChevronRight, AlertCircle, Check,
  Clock, Truck, X, Filter, Loader2, Leaf, BarChart3,
  MapPin, ArrowLeft, MoreVertical, RefreshCw, IndianRupee,
  ImagePlus, ChevronLeft, Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import {
  getDashboard, getProducts, createProduct, updateProduct, deleteProduct,
  getOrders, updateOrderStatus, getDocuments,
  uploadProductImages, deleteProductImage as deleteProductImageApi, setProductPrimaryImage,
  getCategories,
  DashboardData, Product, ProductInput, ProductImage, FarmerOrder, Category,
} from '@/services/farmer';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const categoryEmojiMap: Record<string, string> = {
  Leaf: "🥦",
  Apple: "🍎",
  Milk: "🥛",
  Wheat: "🌾",
};

const getCategoryIconEmoji = (iconName?: string | null) => {
  if (!iconName) return '';
  return categoryEmojiMap[iconName] || iconName;
};

// ============================================
// STAT CARD COMPONENT
// ============================================

function StatCard({ icon: Icon, label, value, subLabel, color }: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  subLabel?: string;
  color: string;
}) {
  return (
    <Card className="p-3 sm:p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs sm:text-sm text-muted-foreground truncate">{label}</p>
          <p className="text-lg sm:text-2xl font-bold text-foreground mt-0.5 sm:mt-1 truncate">{value}</p>
          {subLabel && <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 sm:mt-1">{subLabel}</p>}
        </div>
        <div className={cn('w-8 h-8 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center shrink-0', color)}>
          <Icon className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
        </div>
      </div>
    </Card>
  );
}

// ============================================
// ADD PRODUCT DIALOG
// ============================================

const UNITS = ['kg', 'g', 'piece', 'dozen', 'bunch', 'liter', 'ml', 'pack', 'box'];

const PRODUCT_STEPS = [
  { id: 1, title: 'Basic Info', icon: Package },
  { id: 2, title: 'Pricing', icon: IndianRupee },
  { id: 3, title: 'Images', icon: ImagePlus },
  { id: 4, title: 'Details', icon: Leaf },
];

interface ImageFile {
  id?: string;        // DB id for existing images
  data?: string;      // base64 for new uploads
  url?: string;       // URL for existing images
  is_primary: boolean;
  isNew: boolean;
}

function AddProductDialog({ open, onOpenChange, onSuccess, editProduct }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  editProduct?: Product | null;
}) {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [images, setImages] = useState<ImageFile[]>([]);
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<ProductInput>({
    name: '',
    description: '',
    price: 0,
    unit: 'kg',
    category_id: null,
    min_order_quantity: 1,
    stock_quantity: 0,
    is_organic: false,
    nutritional_info: '',
    tags: [],
    status: 'active',
  });

  // Fetch categories on mount
  useEffect(() => {
    getCategories().then(setCategories).catch(() => {});
  }, []);

  // Reset form on open/edit change
  useEffect(() => {
    if (!open) return;
    setStep(1);
    setRemovedImageIds([]);
    if (editProduct) {
      setForm({
        name: editProduct.name,
        description: editProduct.description || '',
        price: editProduct.price,
        unit: editProduct.unit,
        category_id: editProduct.category_id || null,
        min_order_quantity: editProduct.min_order_quantity,
        stock_quantity: editProduct.stock_quantity,
        is_organic: editProduct.is_organic,
        nutritional_info: editProduct.nutritional_info || '',
        tags: editProduct.tags || [],
        status: editProduct.status,
      });
      // Load existing images
      setImages(
        (editProduct.product_images || []).map(img => ({
          id: img.id,
          url: img.image_url,
          is_primary: img.is_primary,
          isNew: false,
        }))
      );
    } else {
      setForm({
        name: '', description: '', price: 0,
        unit: 'kg', category_id: null, min_order_quantity: 1,
        stock_quantity: 0, is_organic: false, nutritional_info: '',
        tags: [], status: 'active',
      });
      setImages([]);
    }
  }, [editProduct, open]);

  // Validate current step
  const validateStep = (s: number): string | null => {
    if (s === 1) {
      if (!form.name.trim()) return 'Product name is required';
    }
    if (s === 2) {
      if (!form.price || form.price <= 0) return 'Price must be greater than 0';
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) { toast.error(err); return; }
    setStep(prev => Math.min(prev + 1, 4));
  };

  const handleBack = () => setStep(prev => Math.max(prev - 1, 1));

  // Image handling
  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const currentCount = images.length;
    const allowed = 5 - currentCount;
    if (allowed <= 0) { toast.error('Maximum 5 images allowed'); return; }

    const toProcess = Array.from(files).slice(0, allowed);
    toProcess.forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        setImages(prev => [
          ...prev,
          { data: reader.result as string, is_primary: prev.length === 0, isNew: true },
        ]);
      };
      reader.readAsDataURL(file);
    });

    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemoveImage = (index: number) => {
    setImages(prev => {
      const img = prev[index];
      if (!img.isNew && img.id) {
        setRemovedImageIds(r => [...r, img.id!]);
      }
      const updated = prev.filter((_, i) => i !== index);
      // Ensure primary
      if (img.is_primary && updated.length > 0) {
        updated[0].is_primary = true;
      }
      return updated;
    });
  };

  const handleSetPrimary = (index: number) => {
    setImages(prev => prev.map((img, i) => ({
      ...img,
      is_primary: i === index,
    })));
  };

  // Submit
  const handleSubmit = async () => {
    // Validate all steps
    for (let s = 1; s <= 4; s++) {
      const err = validateStep(s);
      if (err) { toast.error(err); setStep(s); return; }
    }

    setIsSubmitting(true);
    try {
      let productId: string;

      if (editProduct) {
        await updateProduct(editProduct.id, form);
        productId = editProduct.id;
      } else {
        const res = await createProduct(form);
        productId = res.data!.product.id;
      }

      // Delete removed images
      for (const imgId of removedImageIds) {
        try { await deleteProductImageApi(productId, imgId); } catch { /* ignore */ }
      }

      // Upload new images
      const newImages = images.filter(img => img.isNew && img.data);
      if (newImages.length > 0) {
        await uploadProductImages(productId, newImages.map(img => ({
          data: img.data!,
          is_primary: img.is_primary,
        })));
      }

      // Sync primary image change for existing images
      const primaryExisting = images.find(img => img.is_primary && !img.isNew && img.id);
      if (primaryExisting && editProduct) {
        // Check if primary changed from original
        const originalPrimary = (editProduct.product_images || []).find(img => img.is_primary);
        if (!originalPrimary || originalPrimary.id !== primaryExisting.id) {
          await setProductPrimaryImage(productId, primaryExisting.id!);
        }
      }

      toast.success(editProduct ? 'Product updated' : 'Product created');
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isLastStep = step === 4;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-lg max-h-[90vh] overflow-hidden flex flex-col p-0">
        {/* Header */}
        <div className="px-4 sm:px-6 pt-4 sm:pt-6 pb-2">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg">{editProduct ? 'Edit Product' : 'Add New Product'}</DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">
              Step {step} of 4: {PRODUCT_STEPS[step - 1].title}
            </DialogDescription>
          </DialogHeader>

          {/* Step indicators */}
          <div className="flex items-center justify-center gap-1 mt-3">
            {PRODUCT_STEPS.map((s, i) => {
              const StepIcon = s.icon;
              const isDone = step > s.id;
              const isCurrent = step === s.id;
              return (
                <div key={s.id} className="flex items-center">
                  <button
                    onClick={() => {
                      if (isDone || isCurrent) setStep(s.id);
                    }}
                    className={cn(
                      'w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-all',
                      isCurrent
                        ? 'bg-primary text-primary-foreground ring-2 ring-primary/30'
                        : isDone
                          ? 'bg-green-500 text-white cursor-pointer'
                          : 'bg-muted text-muted-foreground'
                    )}
                  >
                    {isDone ? <Check className="h-3.5 w-3.5" /> : <StepIcon className="h-3.5 w-3.5" />}
                  </button>
                  {i < PRODUCT_STEPS.length - 1 && (
                    <div className={cn(
                      'w-6 sm:w-10 h-0.5 mx-0.5',
                      step > s.id ? 'bg-green-500' : 'bg-muted'
                    )} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Step content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-3">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.15 }}
            >
              {/* Step 1: Basic Info */}
              {step === 1 && (
                <div className="space-y-3 sm:space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm">Product Name *</Label>
                    <Input
                      placeholder="e.g. Fresh Organic Tomatoes"
                      value={form.name}
                      onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm">Category</Label>
                    <select
                      className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                      value={form.category_id || ''}
                      onChange={(e) => setForm(p => ({ ...p, category_id: e.target.value || null }))}
                    >
                      <option value="">Select a category</option>
                      {categories.map(cat => (
                        <option key={cat.id} value={cat.id}>
                          {cat.icon ? `${getCategoryIconEmoji(cat.icon)} ` : ''}{cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm">Description</Label>
                    <Textarea
                      placeholder="Describe your product — freshness, sourcing, taste..."
                      value={form.description || ''}
                      onChange={(e) => setForm(p => ({ ...p, description: e.target.value }))}
                      rows={3}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm">Tags (comma separated)</Label>
                    <Input
                      placeholder="e.g. organic, seasonal, fresh"
                      value={(form.tags || []).join(', ')}
                      onChange={(e) => setForm(p => ({
                        ...p,
                        tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean),
                      }))}
                    />
                  </div>
                </div>
              )}

              {/* Step 2: Pricing & Stock */}
              {step === 2 && (
                <div className="space-y-3 sm:space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs sm:text-sm">Price (₹) *</Label>
                      <Input
                        type="number"
                        min={0}
                        step={0.01}
                        value={form.price || ''}
                        onChange={(e) => setForm(p => ({ ...p, price: parseFloat(e.target.value) || 0 }))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs sm:text-sm">Unit</Label>
                      <select
                        className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                        value={form.unit}
                        onChange={(e) => setForm(p => ({ ...p, unit: e.target.value }))}
                      >
                        {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs sm:text-sm">Stock Quantity</Label>
                      <Input
                        type="number"
                        min={0}
                        value={form.stock_quantity || ''}
                        onChange={(e) => setForm(p => ({ ...p, stock_quantity: parseInt(e.target.value) || 0 }))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs sm:text-sm">Min Order Qty</Label>
                      <Input
                        type="number"
                        min={1}
                        value={form.min_order_quantity || 1}
                        onChange={(e) => setForm(p => ({ ...p, min_order_quantity: parseInt(e.target.value) || 1 }))}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Step 3: Images */}
              {step === 3 && (
                <div className="space-y-3 sm:space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs sm:text-sm">Product Images ({images.length}/5)</Label>
                    {images.length < 5 && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs h-8 gap-1"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <ImagePlus className="h-3.5 w-3.5" /> Add
                      </Button>
                    )}
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handleImageSelect}
                  />

                  {images.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full border-2 border-dashed border-muted-foreground/30 rounded-lg p-8 text-center hover:border-primary/50 transition-colors"
                    >
                      <Upload className="h-8 w-8 mx-auto text-muted-foreground/40 mb-2" />
                      <p className="text-sm text-muted-foreground">Click to upload product images</p>
                      <p className="text-xs text-muted-foreground/70 mt-1">JPG, PNG up to 5 images</p>
                    </button>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {images.map((img, index) => (
                        <div key={index} className="relative group aspect-square rounded-lg overflow-hidden border border-border">
                          <img
                            src={img.url || img.data}
                            alt={`Product ${index + 1}`}
                            className="w-full h-full object-cover"
                          />
                          {/* Primary badge */}
                          {img.is_primary && (
                            <div className="absolute top-1 left-1 bg-primary text-primary-foreground text-[10px] px-1.5 py-0.5 rounded-full">
                              Primary
                            </div>
                          )}
                          {/* Overlay actions */}
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                            {!img.is_primary && (
                              <button
                                type="button"
                                onClick={() => handleSetPrimary(index)}
                                className="p-1.5 rounded-full bg-white/90 text-green-600 hover:bg-white"
                                title="Set as primary"
                              >
                                <Star className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveImage(index)}
                              className="p-1.5 rounded-full bg-white/90 text-red-600 hover:bg-white"
                              title="Remove image"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                      {images.length < 5 && (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="aspect-square border-2 border-dashed border-muted-foreground/30 rounded-lg flex flex-col items-center justify-center hover:border-primary/50 transition-colors"
                        >
                          <Plus className="h-5 w-5 text-muted-foreground/50" />
                          <span className="text-[10px] text-muted-foreground/50 mt-1">Add</span>
                        </button>
                      )}
                    </div>
                  )}

                  <p className="text-[10px] text-muted-foreground">
                    First image is the primary display image. Hover to change or remove.
                  </p>
                </div>
              )}

              {/* Step 4: Additional Details */}
              {step === 4 && (
                <div className="space-y-3 sm:space-y-4">
                  <div className="flex items-center justify-between p-3 rounded-lg border border-border">
                    <div>
                      <p className="font-medium text-sm text-foreground">Organic Product</p>
                      <p className="text-xs text-muted-foreground">Mark if this is an organic product</p>
                    </div>
                    <Switch
                      checked={form.is_organic || false}
                      onCheckedChange={(checked) => setForm(p => ({ ...p, is_organic: checked }))}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm">Nutrition Facts</Label>
                    <Input
                      placeholder="e.g. Rich in Vitamin C, Lycopene, and Potassium"
                      value={form.nutritional_info || ''}
                      onChange={(e) => setForm(p => ({ ...p, nutritional_info: e.target.value }))}
                    />
                    <p className="text-[10px] text-muted-foreground">Optional — briefly describe nutritional highlights</p>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm">Status</Label>
                    <div className="flex gap-2">
                      {(['active', 'inactive'] as const).map(s => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setForm(p => ({ ...p, status: s }))}
                          className={cn(
                            'px-4 py-2 rounded-lg border text-sm capitalize transition-colors',
                            form.status === s
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'border-border text-foreground hover:border-primary/50'
                          )}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Summary preview */}
                  <div className="p-3 rounded-lg bg-muted/50 border border-border space-y-1.5">
                    <p className="font-medium text-sm text-foreground">Summary</p>
                    <div className="text-xs text-muted-foreground space-y-0.5">
                      <p><span className="font-medium text-foreground">Name:</span> {form.name || '—'}</p>
                      <p><span className="font-medium text-foreground">Category:</span> {categories.find(c => c.id === form.category_id)?.name || 'None'}</p>
                      <p><span className="font-medium text-foreground">Price:</span> ₹{form.price}/{form.unit}</p>
                      <p><span className="font-medium text-foreground">Stock:</span> {form.stock_quantity} {form.unit}</p>
                      <p><span className="font-medium text-foreground">Images:</span> {images.length}</p>
                      {form.is_organic && <p><span className="font-medium text-foreground">Organic:</span> ✓</p>}
                      {form.nutritional_info && <p><span className="font-medium text-foreground">Nutrition:</span> {form.nutritional_info}</p>}
                      {(form.tags || []).length > 0 && <p><span className="font-medium text-foreground">Tags:</span> {form.tags!.join(', ')}</p>}
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer with navigation */}
        <div className="px-4 sm:px-6 pb-4 sm:pb-6 pt-2 border-t border-border flex items-center justify-between gap-2">
          {step > 1 ? (
            <Button variant="outline" size="sm" onClick={handleBack} className="gap-1 text-xs sm:text-sm">
              <ChevronLeft className="h-3.5 w-3.5" /> Back
            </Button>
          ) : (
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} className="text-xs sm:text-sm">
              Cancel
            </Button>
          )}

          {isLastStep ? (
            <Button size="sm" onClick={handleSubmit} disabled={isSubmitting} className="gap-1 text-xs sm:text-sm">
              {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editProduct ? 'Update Product' : 'Add Product'}
            </Button>
          ) : (
            <Button size="sm" onClick={handleNext} className="gap-1 text-xs sm:text-sm">
              Next <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ============================================
// ORDER STATUS UPDATE DIALOG
// ============================================

const ORDER_STATUSES = [
  { value: 'confirmed', label: 'Confirmed', color: 'bg-blue-500' },
  { value: 'processing', label: 'Processing', color: 'bg-yellow-500' },
  { value: 'packed', label: 'Packed', color: 'bg-orange-500' },
  { value: 'shipped', label: 'Shipped', color: 'bg-purple-500' },
  { value: 'delivered', label: 'Delivered', color: 'bg-green-500' },
  { value: 'cancelled', label: 'Cancelled', color: 'bg-red-500' },
];

function OrderStatusDialog({ open, onOpenChange, order, onSuccess }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: FarmerOrder | null;
  onSuccess: () => void;
}) {
  const [status, setStatus] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (order) setStatus(order.status);
  }, [order]);

  const handleUpdate = async () => {
    if (!order) return;
    setIsSubmitting(true);
    try {
      await updateOrderStatus(order.id, status);
      toast.success('Order status updated');
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update Order Status</DialogTitle>
          <DialogDescription>
            Order #{order?.order_number}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-4">
          {ORDER_STATUSES.map(s => (
            <button
              key={s.value}
              type="button"
              onClick={() => setStatus(s.value)}
              className={cn(
                'w-full flex items-center gap-3 p-3 rounded-lg border text-left transition-colors',
                status === s.value
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/50'
              )}
            >
              <div className={cn('w-3 h-3 rounded-full', s.color)} />
              <span className={cn('text-sm', status === s.value && 'font-medium')}>{s.label}</span>
              {status === s.value && <Check className="h-4 w-4 text-primary ml-auto" />}
            </button>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleUpdate} disabled={isSubmitting || status === order?.status} className="gap-2">
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Update Status
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================
// MAIN DASHBOARD PAGE
// ============================================

export default function FarmerDashboardPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<FarmerOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [verified, setVerified] = useState(false);

  // Product dialog
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Order dialog
  const [orderDialogOpen, setOrderDialogOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<FarmerOrder | null>(null);

  // Product filters
  const [productSearch, setProductSearch] = useState('');
  const [productStatusFilter, setProductStatusFilter] = useState<string>('');

  // Redirect
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/auth');
    }
  }, [isAuthenticated, authLoading, navigate]);

  // Check verification status - redirect if not verified
  useEffect(() => {
    if (!authLoading && user?.role === 'farmer') {
      getDocuments()
        .then((docData: any) => {
          if (docData.no_farmer_record) {
            navigate('/farmer/onboarding', { replace: true });
          } else if (!docData.is_verified || docData.verification_status !== 'approved') {
            navigate('/farmer/verification', { replace: true });
          } else {
            setVerified(true);
          }
        })
        .catch(() => {
          // If the documents endpoint fails, farmer profile might not exist
          navigate('/farmer/verification', { replace: true });
        });
    } else if (!authLoading && user?.role === 'customer') {
      navigate('/farmer/onboarding', { replace: true });
    } else if (!authLoading && user?.role === 'admin') {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [user, authLoading, navigate]);

  // Fetch dashboard data
  const fetchDashboard = useCallback(async () => {
    try {
      const response = await getDashboard();
      if (response.data) {
        setDashboardData(response.data);
      }
    } catch {
      // farmer may not exist yet
    }
  }, []);

  const fetchProducts = useCallback(async () => {
    try {
      const response = await getProducts(1, 100, productStatusFilter || undefined);
      if (response.data) {
        setProducts(response.data.products);
      }
    } catch {
      /* empty */
    }
  }, [productStatusFilter]);

  const fetchOrders = useCallback(async () => {
    try {
      const response = await getOrders(1, 50);
      if (response.data) {
        setOrders(response.data.orders);
      }
    } catch {
      /* empty */
    }
  }, []);

  useEffect(() => {
    if (!verified) return;
    const load = async () => {
      setIsLoading(true);
      await Promise.all([fetchDashboard(), fetchProducts(), fetchOrders()]);
      setIsLoading(false);
    };
    load();
  }, [verified, fetchDashboard, fetchProducts, fetchOrders]);

  // Product handlers
  const handleEditProduct = (p: Product) => {
    setEditingProduct(p);
    setProductDialogOpen(true);
  };

  const handleAddProduct = () => {
    setEditingProduct(null);
    setProductDialogOpen(true);
  };

  const handleDeleteProduct = async () => {
    if (!deleteConfirmId) return;
    try {
      await deleteProduct(deleteConfirmId);
      toast.success('Product deleted');
      setDeleteConfirmId(null);
      fetchProducts();
      fetchDashboard();
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed';
      toast.error(msg);
    }
  };

  // Filter products
  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(productSearch.toLowerCase())
  );

  const stats = dashboardData?.stats;

  // ============================================
  // RENDER
  // ============================================

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-card border-b border-border sticky top-0 z-40">
        <div className="container mx-auto px-3 sm:px-4 py-2.5 sm:py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button onClick={() => navigate('/')} className="text-muted-foreground hover:text-foreground shrink-0">
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
                <Leaf className="h-4 w-4 sm:h-5 sm:w-5 text-primary-foreground" />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-bold text-foreground truncate">
                  {dashboardData?.farmer?.farm_name || 'Farmer Dashboard'}
                </h1>
                {dashboardData?.farmer?.city && (
                  <p className="text-[10px] sm:text-xs text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0" />
                    <span className="truncate">{dashboardData.farmer.city}, {dashboardData.farmer.state}</span>
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <Button
                variant="outline"
                size="icon"
                onClick={() => { fetchDashboard(); fetchProducts(); fetchOrders(); }}
                className="h-8 w-8 sm:h-9 sm:w-auto sm:px-3"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline ml-1 text-sm">Refresh</span>
              </Button>
              <Button size="icon" onClick={handleAddProduct} className="h-8 w-8 sm:h-9 sm:w-auto sm:px-3">
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline ml-1 text-sm">Add Product</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6 max-w-5xl">
        {/* Stats */}
        {stats && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3 mb-4 sm:mb-6"
          >
            <StatCard
              icon={Package}
              label="Total Products"
              value={stats.totalProducts}
              subLabel={`${stats.activeProducts} active`}
              color="bg-blue-500"
            />
            <StatCard
              icon={ShoppingCart}
              label="Total Orders"
              value={stats.totalOrders}
              subLabel={`${stats.pendingOrders} pending`}
              color="bg-orange-500"
            />
            <StatCard
              icon={IndianRupee}
              label="Revenue"
              value={`₹${(stats.totalRevenue || 0).toLocaleString('en-IN')}`}
              subLabel={`${stats.completedOrders} completed`}
              color="bg-green-500"
            />
            <StatCard
              icon={Star}
              label="Rating"
              value={stats.avgRating?.toFixed(1) || '—'}
              subLabel={`${stats.totalReviews} reviews`}
              color="bg-yellow-500"
            />
          </motion.div>
        )}

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-3 sm:space-y-4">
          <TabsList className="w-full grid grid-cols-3">
            <TabsTrigger value="overview" className="gap-1 sm:gap-1.5 text-xs sm:text-sm px-2 sm:px-3">
              <BarChart3 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="hidden xs:inline">Overview</span>
              <span className="xs:hidden">Home</span>
            </TabsTrigger>
            <TabsTrigger value="products" className="gap-1 sm:gap-1.5 text-xs sm:text-sm px-2 sm:px-3">
              <Package className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Products
            </TabsTrigger>
            <TabsTrigger value="orders" className="gap-1 sm:gap-1.5 text-xs sm:text-sm px-2 sm:px-3">
              <ShoppingCart className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Orders
            </TabsTrigger>
          </TabsList>

          {/* ===== OVERVIEW TAB ===== */}
          <TabsContent value="overview" className="space-y-4">
            {/* Quick Actions */}
            <Card className="p-3 sm:p-4">
              <h3 className="font-semibold text-sm sm:text-base text-foreground mb-2 sm:mb-3">Quick Actions</h3>
              <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                <Button variant="outline" className="gap-1 sm:gap-2 h-auto py-2.5 sm:py-3 flex-col px-1 sm:px-3" onClick={handleAddProduct}>
                  <Plus className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                  <span className="text-[10px] sm:text-xs leading-tight">Add Product</span>
                </Button>
                <Button variant="outline" className="gap-1 sm:gap-2 h-auto py-2.5 sm:py-3 flex-col px-1 sm:px-3" onClick={() => setActiveTab('products')}>
                  <Eye className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500" />
                  <span className="text-[10px] sm:text-xs leading-tight">Products</span>
                </Button>
                <Button variant="outline" className="gap-1 sm:gap-2 h-auto py-2.5 sm:py-3 flex-col px-1 sm:px-3" onClick={() => setActiveTab('orders')}>
                  <Truck className="h-4 w-4 sm:h-5 sm:w-5 text-orange-500" />
                  <span className="text-[10px] sm:text-xs leading-tight">Orders</span>
                </Button>
                <Button
                  variant="outline"
                  className="gap-1 sm:gap-2 h-auto py-2.5 sm:py-3 flex-col px-1 sm:px-3"
                  onClick={() => navigate('/farmer/profile')}
                >
                  <Edit2 className="h-4 w-4 sm:h-5 sm:w-5 text-green-500" />
                  <span className="text-[10px] sm:text-xs leading-tight">Profile</span>
                </Button>
              </div>
            </Card>

            {/* Recent Orders */}
            <Card className="p-3 sm:p-4">
              <div className="flex items-center justify-between mb-2 sm:mb-3">
                <h3 className="font-semibold text-sm sm:text-base text-foreground">Recent Orders</h3>
                {orders.length > 0 && (
                  <button
                    onClick={() => setActiveTab('orders')}
                    className="text-xs sm:text-sm text-primary flex items-center gap-1 hover:underline"
                  >
                    View all <ChevronRight className="h-3 w-3" />
                  </button>
                )}
              </div>

              {orders.length === 0 ? (
                <div className="text-center py-6 sm:py-8 text-muted-foreground">
                  <ShoppingCart className="h-8 w-8 sm:h-10 sm:w-10 mx-auto mb-2 opacity-40" />
                  <p className="text-xs sm:text-sm">No orders yet</p>
                </div>
              ) : (
                <div className="space-y-1.5 sm:space-y-2">
                  {orders.slice(0, 5).map(order => (
                    <div
                      key={order.id}
                      className="flex items-center justify-between p-2.5 sm:p-3 rounded-lg border border-border hover:bg-accent/50 transition-colors gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-xs sm:text-sm text-foreground">#{order.order_number}</p>
                        <p className="text-[10px] sm:text-xs text-muted-foreground">
                          {new Date(order.created_at).toLocaleDateString('en-IN')}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        <p className="font-medium text-xs sm:text-sm">₹{order.total_amount}</p>
                        <Badge
                          variant="outline"
                          className={cn('text-[10px] sm:text-xs capitalize', getOrderStatusColor(order.status))}
                        >
                          {order.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Out of Stock Alert */}
            {(stats?.outOfStockProducts || 0) > 0 && (
              <Card className="p-3 sm:p-4 border-destructive/30 bg-destructive/5">
                <div className="flex items-start gap-2 sm:gap-3">
                  <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 text-destructive mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium text-sm sm:text-base text-destructive">Stock Alert</p>
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      {stats?.outOfStockProducts} product(s) are out of stock.
                      Update your inventory to avoid missing orders.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-2"
                      onClick={() => { setProductStatusFilter('out_of_stock'); setActiveTab('products'); }}
                    >
                      View Out of Stock
                    </Button>
                  </div>
                </div>
              </Card>
            )}
          </TabsContent>

          {/* ===== PRODUCTS TAB ===== */}
          <TabsContent value="products" className="space-y-3 sm:space-y-4">
            {/* Search & Filter */}
            <div className="flex flex-col gap-2 sm:gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search products..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <div className="flex gap-2">
                <select
                  className="h-9 sm:h-10 flex-1 sm:flex-none rounded-md border border-input bg-background px-2 sm:px-3 text-xs sm:text-sm"
                  value={productStatusFilter}
                  onChange={(e) => setProductStatusFilter(e.target.value)}
                >
                  <option value="">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="out_of_stock">Out of Stock</option>
                </select>
                <Button size="sm" onClick={handleAddProduct} className="gap-1 whitespace-nowrap h-9 sm:h-10 text-xs sm:text-sm">
                  <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Add Product
                </Button>
              </div>
            </div>

            {/* Product List */}
            {filteredProducts.length === 0 ? (
              <Card className="p-6 sm:p-8 text-center">
                <Package className="h-10 w-10 sm:h-12 sm:w-12 mx-auto text-muted-foreground/40 mb-2 sm:mb-3" />
                <p className="font-medium text-sm sm:text-base text-foreground">No products found</p>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                  {products.length === 0
                    ? 'Start by adding your first product'
                    : 'Try adjusting your search or filters'}
                </p>
                {products.length === 0 && (
                  <Button size="sm" onClick={handleAddProduct} className="mt-3 sm:mt-4 gap-2 text-xs sm:text-sm">
                    <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Add Your First Product
                  </Button>
                )}
              </Card>
            ) : (
              <div className="space-y-2">
                {filteredProducts.map((product, index) => (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                  >
                    <Card className="p-3 sm:p-4 hover:shadow-sm transition-shadow">
                      <div className="flex items-start justify-between gap-2">
                        {/* Product image + info */}
                        <div className="flex items-start gap-2.5 sm:gap-3 flex-1 min-w-0">
                          {/* Primary image thumbnail */}
                          <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-lg overflow-hidden bg-muted shrink-0">
                            {(() => {
                              const primaryImg = (product.product_images || []).find(img => img.is_primary) || (product.product_images || [])[0];
                              return primaryImg ? (
                                <img src={primaryImg.image_url} alt={product.name} className="h-full w-full object-cover" />
                              ) : (
                                <div className="h-full w-full flex items-center justify-center text-muted-foreground">
                                  <ImagePlus className="h-5 w-5 sm:h-6 sm:w-6" />
                                </div>
                              );
                            })()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                              <h4 className="font-medium text-sm sm:text-base text-foreground truncate max-w-[180px] sm:max-w-none">{product.name}</h4>
                            {product.is_organic && (
                              <Badge variant="outline" className="text-green-600 border-green-300 text-[10px] sm:text-xs shrink-0 py-0 h-5">
                                <Leaf className="h-2.5 w-2.5 sm:h-3 sm:w-3 mr-0.5" /> Organic
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center flex-wrap gap-x-2 sm:gap-x-3 gap-y-0.5 mt-1 text-xs sm:text-sm text-muted-foreground">
                            <span className="font-medium text-foreground">₹{product.price}/{product.unit}</span>
                            {product.compare_at_price && (
                              <span className="line-through text-[10px] sm:text-xs">₹{product.compare_at_price}</span>
                            )}
                            <span>Stock: {product.stock_quantity}</span>
                            <span className="hidden sm:inline">Sold: {product.total_sold}</span>
                          </div>
                        </div>
                        </div>
                        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                          <Badge
                            variant="outline"
                            className={cn('text-[10px] sm:text-xs capitalize hidden sm:inline-flex', getProductStatusColor(product.status))}
                          >
                            {product.status === 'out_of_stock' ? 'Out of Stock' : product.status}
                          </Badge>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-7 w-7 sm:h-8 sm:w-8">
                                <MoreVertical className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleEditProduct(product)}>
                                <Edit2 className="h-4 w-4 mr-2" /> Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => setDeleteConfirmId(product.id)}
                              >
                                <Trash2 className="h-4 w-4 mr-2" /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                      {/* Mobile-only status badge row */}
                      <div className="flex items-center gap-2 mt-1.5 sm:hidden">
                        <Badge
                          variant="outline"
                          className={cn('text-[10px] capitalize', getProductStatusColor(product.status))}
                        >
                          {product.status === 'out_of_stock' ? 'Out of Stock' : product.status}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground">Sold: {product.total_sold}</span>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* ===== ORDERS TAB ===== */}
          <TabsContent value="orders" className="space-y-3 sm:space-y-4">
            {orders.length === 0 ? (
              <Card className="p-6 sm:p-8 text-center">
                <ShoppingCart className="h-10 w-10 sm:h-12 sm:w-12 mx-auto text-muted-foreground/40 mb-2 sm:mb-3" />
                <p className="font-medium text-sm sm:text-base text-foreground">No orders yet</p>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                  Orders will appear here when customers purchase your products
                </p>
              </Card>
            ) : (
              <div className="space-y-2 sm:space-y-3">
                {orders.map((order, index) => (
                  <motion.div
                    key={order.id}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                  >
                    <Card className="p-3 sm:p-4">
                      {/* Order header - always horizontal */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                          <p className="font-medium text-xs sm:text-sm text-foreground">#{order.order_number}</p>
                          <Badge
                            variant="outline"
                            className={cn('text-[10px] sm:text-xs capitalize', getOrderStatusColor(order.status))}
                          >
                            {order.status}
                          </Badge>
                        </div>
                        <p className="font-semibold text-sm sm:text-base text-foreground shrink-0">₹{order.total_amount}</p>
                      </div>

                      {/* Date & payment */}
                      <div className="flex items-center justify-between mt-1.5 sm:mt-2">
                        <p className="text-[10px] sm:text-xs text-muted-foreground">
                          {new Date(order.created_at).toLocaleDateString('en-IN', {
                            day: 'numeric', month: 'short', year: 'numeric',
                          })}
                          <span className="hidden sm:inline">
                            {' '}{new Date(order.created_at).toLocaleTimeString('en-IN', {
                              hour: '2-digit', minute: '2-digit',
                            })}
                          </span>
                        </p>
                        <Badge
                          variant="outline"
                          className={cn(
                            'text-[10px] sm:text-xs',
                            order.payment_status === 'paid' ? 'text-green-600 border-green-300' : 'text-yellow-600 border-yellow-300'
                          )}
                        >
                          {order.payment_status}
                        </Badge>
                      </div>

                      {/* Order items preview */}
                      {order.order_items && order.order_items.length > 0 && (
                        <div className="mt-2 pt-2 border-t border-border space-y-0.5 sm:space-y-1">
                          {order.order_items.slice(0, 2).map(item => (
                            <p key={item.id} className="text-xs sm:text-sm text-muted-foreground truncate">
                              {item.product_name} × {item.quantity} {item.unit}
                            </p>
                          ))}
                          {order.order_items.length > 2 && (
                            <p className="text-[10px] sm:text-xs text-muted-foreground">
                              +{order.order_items.length - 2} more items
                            </p>
                          )}
                        </div>
                      )}

                      {/* Action button */}
                      <div className="mt-2 sm:mt-3">
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-[10px] sm:text-xs h-7 sm:h-8 w-full sm:w-auto"
                          onClick={() => { setSelectedOrder(order); setOrderDialogOpen(true); }}
                        >
                          Update Status
                        </Button>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Dialogs */}
      <AddProductDialog
        open={productDialogOpen}
        onOpenChange={setProductDialogOpen}
        editProduct={editingProduct}
        onSuccess={() => { fetchProducts(); fetchDashboard(); }}
      />

      <OrderStatusDialog
        open={orderDialogOpen}
        onOpenChange={setOrderDialogOpen}
        order={selectedOrder}
        onSuccess={() => { fetchOrders(); fetchDashboard(); }}
      />

      {/* Delete Confirmation */}
      <Dialog open={!!deleteConfirmId} onOpenChange={() => setDeleteConfirmId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Product</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this product? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirmId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDeleteProduct} className="gap-2">
              <Trash2 className="h-4 w-4" /> Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============================================
// HELPERS
// ============================================

function getProductStatusColor(status: string) {
  switch (status) {
    case 'active': return 'text-green-600 border-green-300';
    case 'inactive': return 'text-gray-500 border-gray-300';
    case 'out_of_stock': return 'text-red-600 border-red-300';
    default: return '';
  }
}

function getOrderStatusColor(status: string) {
  switch (status) {
    case 'pending': return 'text-yellow-600 border-yellow-300';
    case 'confirmed': return 'text-blue-600 border-blue-300';
    case 'processing': return 'text-purple-600 border-purple-300';
    case 'packed': return 'text-orange-600 border-orange-300';
    case 'shipped': return 'text-indigo-600 border-indigo-300';
    case 'delivered': return 'text-green-600 border-green-300';
    case 'cancelled': return 'text-red-600 border-red-300';
    default: return '';
  }
}
