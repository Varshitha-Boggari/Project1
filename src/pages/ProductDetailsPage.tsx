import { useState, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { WishlistButton } from "@/components/ui/wishlist-button";
import { ScrollReveal } from "@/components/ui/motion";
import {
  ArrowLeft,
  Star,
  Minus,
  Plus,
  Share2,
  MapPin,
  Check,
  Loader2,
  PackageOpen,
} from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useWishlist } from "@/contexts/WishlistContext";
import { useRecentlyViewed } from "@/contexts/RecentlyViewedContext";
import { toast } from "@/hooks/use-toast";
import {
  getProductById, getPrimaryImageUrl,
  PublicProduct,
} from "@/services/products";

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { addToRecentlyViewed } = useRecentlyViewed();
  const [quantity, setQuantity] = useState(1);
  const [isAdded, setIsAdded] = useState(false);
  const [product, setProduct] = useState<PublicProduct | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch product
  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    getProductById(id)
      .then((res) => {
        setProduct(res.product);
      })
      .catch((err) => {
        setError(err.message || 'Product not found');
      })
      .finally(() => setIsLoading(false));
  }, [id]);

  // Track recently viewed
  useEffect(() => {
    if (!product) return;
    const imageUrl = getPrimaryImageUrl(product);
    addToRecentlyViewed({
      id: product.id,
      name: product.name,
      price: product.price,
      image: imageUrl || '',
      unit: product.unit,
    });
  }, [product?.id]);

  const handleAddToCart = () => {
    if (!product) return;
    const imageUrl = getPrimaryImageUrl(product);
    const farmer = product.farmers;
    for (let i = 0; i < quantity; i++) {
      addToCart({
        id: product.id,
        name: product.name,
        price: product.price,
        image: imageUrl || '',
        unit: product.unit,
        farmerId: farmer?.id || product.farmer_id,
        farmerName: farmer?.farm_name || '',
      });
    }
    setIsAdded(true);
    toast({
      title: "Added to cart!",
      description: `${quantity} x ${product.name} added to your cart.`,
    });
    setTimeout(() => setIsAdded(false), 2000);
  };

  const handleShare = async () => {
    if (!product) return;
    const farmer = product.farmers;
    if (navigator.share) {
      await navigator.share({
        title: product.name,
        text: `Check out ${product.name} from ${farmer?.farm_name || 'Farm2Home'}!`,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast({
        title: "Link copied!",
        description: "Product link copied to clipboard.",
      });
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center py-32 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin mb-3" />
          <p className="text-sm">Loading product...</p>
        </div>
      </Layout>
    );
  }

  // Error / Not found
  if (error || !product) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center py-32 text-muted-foreground">
          <PackageOpen className="h-12 w-12 mb-3 text-muted-foreground/50" />
          <p className="font-medium text-foreground">{error || 'Product not found'}</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate('/products')}>
            Back to Products
          </Button>
        </div>
      </Layout>
    );
  }

  const imageUrl = getPrimaryImageUrl(product);
  const farmer = product.farmers;

  return (
    <Layout>
      <div className="container mx-auto px-4 py-6">
        {/* Back Button */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <Link
            to="/products"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6"
          >
            <ArrowLeft className="h-5 w-5" />
            <span>Back to Products</span>
          </Link>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Product Image */}
          <ScrollReveal>
            <div className="relative">
              <motion.div
                className="aspect-square rounded-2xl overflow-hidden shadow-card"
                whileHover={{ scale: 1.02 }}
                transition={{ duration: 0.3 }}
              >
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-muted flex items-center justify-center">
                    <PackageOpen className="h-16 w-16 text-muted-foreground/40" />
                  </div>
                )}
              </motion.div>
              {product.is_organic && (
                <Badge variant="organic" className="absolute top-4 left-4">
                  Organic
                </Badge>
              )}
              <div className="absolute top-4 right-4 flex gap-2">
                <WishlistButton
                  isActive={isInWishlist(product.id)}
                  onClick={() =>
                    toggleWishlist({
                      id: product.id,
                      name: product.name,
                      price: product.price,
                      image: imageUrl || '',
                      unit: product.unit,
                      farmerId: farmer?.id || product.farmer_id,
                      farmerName: farmer?.farm_name || '',
                    })
                  }
                  size="md"
                />
                <motion.div whileTap={{ scale: 0.9 }}>
                  <Button
                    variant="secondary"
                    size="icon"
                    className="rounded-full bg-card/90 backdrop-blur-sm"
                    onClick={handleShare}
                  >
                    <Share2 className="h-5 w-5" />
                  </Button>
                </motion.div>
              </div>
            </div>
          </ScrollReveal>

          {/* Product Details */}
          <div>
            <ScrollReveal delay={0.1}>
              <h1 className="text-3xl font-bold text-foreground">
                {product.name}
              </h1>

              <div className="flex items-center gap-4 mt-3">
                <div className="flex items-center gap-1">
                  <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
                  <span className="font-medium">{product.avg_rating?.toFixed(1) || '0.0'}</span>
                  <span className="text-muted-foreground">
                    ({product.total_reviews || 0} reviews)
                  </span>
                </div>
              </div>

              {farmer && (
                <div className="flex items-center gap-2 mt-3 text-muted-foreground">
                  <MapPin className="h-4 w-4 text-primary" />
                  <span>{farmer.farm_name}, {farmer.city}</span>
                </div>
              )}
            </ScrollReveal>

            <ScrollReveal delay={0.2}>
              {product.description && (
                <p className="text-muted-foreground mt-4">{product.description}</p>
              )}

              {product.nutritional_info && (
                <motion.div
                  className="mt-6 p-4 bg-secondary rounded-xl"
                  whileHover={{ scale: 1.01 }}
                >
                  <h3 className="font-semibold text-foreground mb-2">
                    Nutrition Facts
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {product.nutritional_info}
                  </p>
                </motion.div>
              )}

              {farmer && (
                <div className="mt-6">
                  <Link
                    to={`/farmers/${farmer.id}`}
                    className="text-primary hover:underline font-medium"
                  >
                    From {farmer.farm_name}
                  </Link>
                </div>
              )}
            </ScrollReveal>

            {/* Price & Quantity */}
            <ScrollReveal delay={0.3}>
              <motion.div
                className="mt-8 p-6 bg-card rounded-2xl shadow-card border border-border"
                whileHover={{ boxShadow: "var(--shadow-elevated)" }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <motion.span
                      key={product.price}
                      initial={{ scale: 1 }}
                      animate={{ scale: [1, 1.1, 1] }}
                      className="text-3xl font-bold text-primary"
                    >
                      ₹{product.price}
                    </motion.span>
                    <span className="text-muted-foreground">
                      /{product.unit}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 bg-secondary rounded-xl p-1">
                    <motion.div whileTap={{ scale: 0.9 }}>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      >
                        <Minus className="h-5 w-5" />
                      </Button>
                    </motion.div>
                    <motion.span
                      key={quantity}
                      initial={{ scale: 1.2 }}
                      animate={{ scale: 1 }}
                      className="w-10 text-center font-bold text-lg"
                    >
                      {quantity}
                    </motion.span>
                    <motion.div whileTap={{ scale: 0.9 }}>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setQuantity(quantity + 1)}
                      >
                        <Plus className="h-5 w-5" />
                      </Button>
                    </motion.div>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
                  <span className="text-muted-foreground">Total Price</span>
                  <motion.span
                    key={product.price * quantity}
                    initial={{ scale: 1.1, color: "hsl(var(--accent))" }}
                    animate={{ scale: 1, color: "hsl(var(--primary))" }}
                    className="text-2xl font-bold text-primary"
                  >
                    ₹{(product.price * quantity).toFixed(0)}
                  </motion.span>
                </div>

                <motion.div whileTap={{ scale: 0.98 }}>
                  <Button
                    variant="hero"
                    size="xl"
                    className="w-full mt-4"
                    onClick={handleAddToCart}
                  >
                    <AnimatePresence mode="wait">
                      {isAdded ? (
                        <motion.span
                          key="added"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="flex items-center gap-2"
                        >
                          <Check className="h-5 w-5" />
                          Added to Cart!
                        </motion.span>
                      ) : (
                        <motion.span
                          key="add"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                        >
                          Add to Cart
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </Button>
                </motion.div>
              </motion.div>
            </ScrollReveal>
          </div>
        </div>
      </div>
    </Layout>
  );
}
