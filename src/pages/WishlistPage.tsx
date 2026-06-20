import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Layout } from "@/components/layout/Layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { WishlistButton } from "@/components/ui/wishlist-button";
import {
  Heart,
  ShoppingCart,
  Trash2,
  ArrowLeft,
  Leaf,
  Loader2,
  PackageOpen,
} from "lucide-react";
import { useWishlist } from "@/contexts/WishlistContext";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";

export default function WishlistPage() {
  const navigate = useNavigate();
  const { items, removeFromWishlist, isLoading } = useWishlist();
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth();

  const handleAddToCart = (item: typeof items[0]) => {
    addToCart({
      id: item.id,
      name: item.name,
      price: item.price,
      image: item.image,
      unit: item.unit,
      farmerId: item.farmerId,
      farmerName: item.farmerName,
    });
    toast({
      title: "Added to cart",
      description: `${item.name} has been added to your cart.`,
    });
  };

  const handleRemove = (item: typeof items[0]) => {
    removeFromWishlist(item.id);
    toast({
      title: "Removed",
      description: `${item.name} removed from wishlist.`,
    });
  };

  // Loading state
  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  // Empty state
  if (items.length === 0) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-6">
          {/* Back button - mobile */}
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4 md:hidden"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>

          <EmptyState
            icon={Heart}
            title="Your wishlist is empty"
            description={
              isAuthenticated
                ? "Save products you love by tapping the heart icon. They'll show up here!"
                : "Sign in to save your wishlist across devices, or browse products to get started!"
            }
            actionLabel="Browse Products"
            actionPath="/products"
          />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-4 md:py-6 pb-24 md:pb-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-4 md:mb-6">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center justify-center h-9 w-9 rounded-full bg-muted hover:bg-muted/80 transition-colors md:hidden"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <motion.h1
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-xl md:text-3xl font-bold text-foreground"
            >
              My Wishlist
            </motion.h1>
            <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
              {items.length} {items.length === 1 ? "item" : "items"} saved
            </p>
          </div>
        </div>

        {/* Product Grid - 2 cols mobile, 3 tablet, 4 desktop */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-4">
          <AnimatePresence mode="popLayout">
            {items.map((item, index) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                transition={{ delay: index * 0.03 }}
              >
                <Card className="group overflow-hidden h-full flex flex-col">
                  {/* Image */}
                  <Link to={`/products/${item.id}`} className="block relative">
                    <div className="aspect-square overflow-hidden bg-muted">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <PackageOpen className="h-10 w-10 text-muted-foreground/30" />
                        </div>
                      )}
                    </div>

                    {/* Wishlist remove button */}
                    <WishlistButton
                      isActive={true}
                      onClick={() => handleRemove(item)}
                      size="sm"
                      className="absolute top-2 right-2"
                    />

                    {/* Organic badge */}
                    {(item as any).is_organic && (
                      <Badge className="absolute top-2 left-2 bg-green-600/90 text-white border-0 text-[10px] px-1.5 py-0.5">
                        <Leaf className="h-2.5 w-2.5 mr-0.5" />
                        Organic
                      </Badge>
                    )}
                  </Link>

                  {/* Info */}
                  <div className="p-2.5 md:p-3 flex flex-col flex-1">
                    <Link to={`/products/${item.id}`}>
                      <h3 className="font-medium text-sm text-foreground line-clamp-2 group-hover:text-primary transition-colors leading-tight">
                        {item.name}
                      </h3>
                    </Link>

                    {item.farmerName && (
                      <p className="text-[11px] md:text-xs text-muted-foreground mt-1 truncate">
                        {item.farmerName}
                      </p>
                    )}

                    <div className="flex items-baseline gap-1 mt-1.5">
                      <span className="font-bold text-sm md:text-base text-foreground">
                        ₹{item.price}
                      </span>
                      <span className="text-[10px] md:text-xs text-muted-foreground">
                        /{item.unit}
                      </span>
                    </div>

                    {/* Add to Cart button */}
                    <div className="mt-auto pt-2.5">
                      <Button
                        size="sm"
                        className="w-full h-8 text-xs md:text-sm gap-1.5"
                        onClick={() => handleAddToCart(item)}
                      >
                        <ShoppingCart className="h-3.5 w-3.5" />
                        Add to Cart
                      </Button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </Layout>
  );
}
