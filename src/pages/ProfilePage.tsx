import { useState, useRef, useEffect } from "react";
import { Layout } from "@/components/layout/Layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollReveal } from "@/components/ui/motion";

import { useAuth } from "@/contexts/AuthContext";
import {
  User,
  Settings,
  ShoppingBag,
  Heart,
  MapPin,
  ChevronRight,
  LogOut,
  Camera,
  Mail,
  Phone,
  Loader2,
  Pencil,
  Trash2,
  ImagePlus,
  Leaf,
  BarChart3,
  ShieldCheck,
  Store,
  FileCheck,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { toast } from "sonner";

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading, logout, uploadProfileImage, deleteProfileImage } = useAuth();
  
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [showPhotoMenu, setShowPhotoMenu] = useState(false);
  const photoMenuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleImageClick = () => {
    if (isAuthenticated) {
      if (user?.avatar_url) {
        // Show menu if user has profile pic
        setShowPhotoMenu(!showPhotoMenu);
      } else if (fileInputRef.current) {
        // Direct upload if no profile pic
        fileInputRef.current.click();
      }
    }
  };

  const handleReplacePhoto = () => {
    setShowPhotoMenu(false);
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleRemovePhoto = async () => {
    setShowPhotoMenu(false);
    await deleteProfileImage();
  };

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (photoMenuRef.current && !photoMenuRef.current.contains(event.target as Node)) {
        setShowPhotoMenu(false);
      }
    };

    if (showPhotoMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showPhotoMenu]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    setIsUploadingImage(true);
    await uploadProfileImage(file);
    setIsUploadingImage(false);
    
    // Clear input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-6">
        {/* Hidden file input for image upload */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImageUpload}
        />

        {/* Profile Header */}
        <ScrollReveal>
          <Card className="p-6 mb-6">
            {isAuthenticated && user ? (
              // Logged in user profile
              <>
                <div className="flex items-start gap-4">
                  {/* Profile Image */}
                  <div className="relative" ref={photoMenuRef}>
                    <motion.div
                      whileHover={{ scale: 1.05 }}
                      onClick={handleImageClick}
                      className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center cursor-pointer overflow-hidden border-2 border-primary/20"
                    >
                      {isUploadingImage ? (
                        <Loader2 className="h-8 w-8 text-primary animate-spin" />
                      ) : user.avatar_url ? (
                        <img 
                          src={user.avatar_url} 
                          alt={user.username || 'Profile'} 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="h-10 w-10 text-primary" />
                      )}
                    </motion.div>
                    {/* Icon overlay - Camera if no photo, Pencil if photo exists */}
                    <div 
                      onClick={handleImageClick}
                      className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-primary flex items-center justify-center cursor-pointer shadow-md"
                    >
                      {user.avatar_url ? (
                        <Pencil className="h-3.5 w-3.5 text-primary-foreground" />
                      ) : (
                        <Camera className="h-4 w-4 text-primary-foreground" />
                      )}
                    </div>

                    {/* Photo options dropdown menu */}
                    {showPhotoMenu && user.avatar_url && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: -5 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -5 }}
                        className="absolute top-full left-0 mt-2 bg-card border border-border rounded-lg shadow-lg overflow-hidden z-50 min-w-[160px]"
                      >
                        <button
                          onClick={handleReplacePhoto}
                          className="w-full flex items-center gap-3 px-4 py-3 text-sm text-foreground hover:bg-muted transition-colors"
                        >
                          <ImagePlus className="h-4 w-4 text-primary" />
                          Replace Photo
                        </button>
                        <button
                          onClick={handleRemovePhoto}
                          className="w-full flex items-center gap-3 px-4 py-3 text-sm text-destructive hover:bg-muted transition-colors border-t border-border"
                        >
                          <Trash2 className="h-4 w-4" />
                          Remove Photo
                        </button>
                      </motion.div>
                    )}
                  </div>

                  {/* User Info */}
                  <div className="flex-1">
                    <h1 className="text-xl font-bold text-foreground">
                      {user.username || 'Welcome!'}
                    </h1>
                    <div className="flex items-center gap-2 mt-1 text-muted-foreground text-sm">
                      <Mail className="h-4 w-4" />
                      <span>{user.email}</span>
                    </div>
                    {user.phone && (
                      <div className="flex items-center gap-2 mt-1 text-muted-foreground text-sm">
                        <Phone className="h-4 w-4" />
                        <span>{user.phone}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Logout Button */}
                <div className="flex justify-end mt-4">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={handleLogout}
                    className="text-destructive hover:text-destructive"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Sign Out
                  </Button>
                </div>
              </>
            ) : (
              // Guest user - show sign in prompt
              <>
                <div className="flex items-center gap-4">
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center"
                  >
                    <User className="h-10 w-10 text-primary" />
                  </motion.div>
                  <div className="flex-1">
                    <h1 className="text-xl font-bold text-foreground">Welcome!</h1>
                    <p className="text-muted-foreground">
                      Sign in to manage your orders
                    </p>
                  </div>
                </div>
                <Link to="/auth" className="block mt-4">
                  <motion.div whileTap={{ scale: 0.98 }}>
                    <Button variant="hero" className="w-full">
                      Sign In / Sign Up
                    </Button>
                  </motion.div>
                </Link>
              </>
            )}
          </Card>
        </ScrollReveal>

        {/* Quick Links */}
        <ScrollReveal delay={0.2}>
          <h2 className="text-lg font-semibold text-foreground mb-3">
            Quick Links
          </h2>
          <div className="space-y-3">
            {[
              {
                icon: User,
                label: "My Profile",
                desc: "Personal information",
                path: "/my-profile",
              },
              {
                icon: ShoppingBag,
                label: "My Orders",
                desc: "Track your orders",
                path: "/orders",
              },
              {
                icon: Heart,
                label: "Wishlist",
                desc: "Your saved items",
                path: "/wishlist",
              },
              {
                icon: MapPin,
                label: "Addresses",
                desc: "Manage delivery addresses",
                path: "/addresses",
              },
              {
                icon: Settings,
                label: "Settings",
                desc: "Display & Accessibility",
                path: "/settings",
              },
            ].map((item, index) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 + index * 0.05 }}
              >
                <Link to={item.path}>
                  <Card className="p-4 hover:shadow-card transition-shadow">
                    <div className="w-full flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-secondary flex items-center justify-center">
                      <item.icon className="h-6 w-6 text-primary" />
                    </div>
                    <div className="flex-1 text-left">
                      <h3 className="font-medium text-foreground">{item.label}</h3>
                      <p className="text-sm text-muted-foreground">{item.desc}</p>
                    </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    </div>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </div>
        </ScrollReveal>

        {/* Farmer Quick Links - only for farmer accounts */}
        {user?.role === 'farmer' && (
          <ScrollReveal delay={0.3}>
            <h2 className="text-lg font-semibold text-foreground mb-3 mt-6">
              Farmer Tools
            </h2>
            <div className="space-y-3">
              {[
                {
                  icon: Store,
                  label: "Farm Setup",
                  desc: "Edit farm details & onboarding info",
                  path: "/farmer/onboarding",
                },
                {
                  icon: FileCheck,
                  label: "Document Verification",
                  desc: "Upload & manage verification documents",
                  path: "/farmer/verification",
                },
              ].map((item, index) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + index * 0.05 }}
                >
                  <Link to={item.path}>
                    <Card className="p-4 hover:shadow-card transition-shadow border-primary/10">
                      <div className="w-full flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                          <item.icon className="h-6 w-6 text-primary" />
                        </div>
                        <div className="flex-1 text-left">
                          <h3 className="font-medium text-foreground">{item.label}</h3>
                          <p className="text-sm text-muted-foreground">{item.desc}</p>
                        </div>
                        <ChevronRight className="h-5 w-5 text-muted-foreground" />
                      </div>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </div>
          </ScrollReveal>
        )}

        {/* Farmer CTA / Dashboard Link */}
        <ScrollReveal delay={0.4}>
          {user?.role === 'admin' ? (
            <Link to="/admin/dashboard">
              <Card className="mt-6 p-6 bg-gradient-to-r from-violet-600 to-purple-600 text-white hover:opacity-95 transition-opacity">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
                      <ShieldCheck className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg">Admin Panel</h3>
                      <p className="text-white/80 text-sm mt-0.5">
                        Manage users, farmers, products &amp; orders
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-white/60" />
                </div>
              </Card>
            </Link>
          ) : user?.role === 'farmer' ? (
            <Link to="/farmer/dashboard">
              <Card className="mt-6 p-6 bg-primary text-primary-foreground hover:opacity-95 transition-opacity">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary-foreground/20 flex items-center justify-center">
                      <BarChart3 className="h-5 w-5 text-primary-foreground" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg">Farmer Dashboard</h3>
                      <p className="text-primary-foreground/80 text-sm mt-0.5">
                        Manage products, orders &amp; your farm
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-primary-foreground/60" />
                </div>
              </Card>
            </Link>
          ) : (
            <Card variant="offer" className="mt-6 p-6">
              <h3 className="font-bold text-lg text-primary-foreground">
                Are you a farmer?
              </h3>
              <p className="text-primary-foreground/90 text-sm mt-1">
                Join Farm2Home to sell your produce directly to customers!
              </p>
              <Link to="/auth">
                <motion.div whileTap={{ scale: 0.98 }}>
                  <Button variant="secondary" className="mt-4 bg-card text-primary">
                    Register as Farmer
                  </Button>
                </motion.div>
              </Link>
            </Card>
          )}
        </ScrollReveal>

        {/* App Info */}
        <div className="mt-8 text-center">
          <p className="text-sm text-muted-foreground">Farm2Home v1.0.0</p>
          <p className="text-xs text-muted-foreground mt-1">
            © 2026 Farm2Home. All rights reserved.
          </p>
        </div>
      </div>
    </Layout>
  );
}
