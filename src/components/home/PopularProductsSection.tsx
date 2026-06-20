import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { WishlistButton } from "@/components/ui/wishlist-button";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/ui/motion";
import { Plus, Star } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useWishlist } from "@/contexts/WishlistContext";

import productTomatoes from "@/assets/product-tomatoes.jpg";
import productBroccoli from "@/assets/product-broccoli.jpg";
import productOranges from "@/assets/product-oranges.jpg";
import productSpinach from "@/assets/product-spinach.jpg";
import productCarrots from "@/assets/product-carrots.jpg";
import productStrawberries from "@/assets/product-strawberries.jpg";

const products = [
  {
    id: "1",
    name: "Fresh Tomatoes",
    price: 40,
    unit: "kg",
    image: productTomatoes,
    rating: 4.8,
    reviews: 124,
    farmerId: "f1",
    farmerName: "Green Valley Farm",
    organic: true,
  },
  {
    id: "2",
    name: "Organic Broccoli",
    price: 60,
    unit: "bunch",
    image: productBroccoli,
    rating: 4.6,
    reviews: 89,
    farmerId: "f2",
    farmerName: "Sunny Acres",
    organic: true,
  },
  {
    id: "3",
    name: "Fresh Oranges",
    price: 80,
    unit: "kg",
    image: productOranges,
    rating: 4.9,
    reviews: 156,
    farmerId: "f1",
    farmerName: "Green Valley Farm",
    organic: false,
  },
  {
    id: "4",
    name: "Baby Spinach",
    price: 30,
    unit: "pack",
    image: productSpinach,
    rating: 4.7,
    reviews: 67,
    farmerId: "f3",
    farmerName: "Mountain Greens",
    organic: true,
  },
  {
    id: "5",
    name: "Fresh Carrots",
    price: 35,
    unit: "bunch",
    image: productCarrots,
    rating: 4.5,
    reviews: 102,
    farmerId: "f2",
    farmerName: "Sunny Acres",
    organic: true,
  },
  {
    id: "6",
    name: "Strawberries",
    price: 150,
    unit: "box",
    image: productStrawberries,
    rating: 4.9,
    reviews: 203,
    farmerId: "f3",
    farmerName: "Mountain Greens",
    organic: true,
  },
];

export function PopularProductsSection() {
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();

  return (
    <section className="py-6 md:py-12 bg-secondary/30">
      <div className="container mx-auto px-4">
        <ScrollReveal>
          <div className="flex items-center justify-between mb-4 md:mb-6">
            <h2 className="text-lg md:text-2xl font-bold text-foreground">
              Popular Products
            </h2>
            <Link
              to="/products"
              className="text-sm font-medium text-primary hover:underline"
            >
              View All
            </Link>
          </div>
        </ScrollReveal>

        {/* Mobile - Horizontal Scroll */}
        <div className="md:hidden flex gap-3 overflow-x-auto hide-scrollbar pb-2">
          {products.map((product, index) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="flex-shrink-0 w-40"
            >
              <Card variant="product" className="relative overflow-hidden">
                <Link to={`/products/${product.id}`}>
                  <div className="relative aspect-square overflow-hidden">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                    {product.organic && (
                      <Badge variant="organic" className="absolute top-2 left-2">
                        Organic
                      </Badge>
                    )}
                    <WishlistButton
                      isActive={isInWishlist(product.id)}
                      onClick={() =>
                        toggleWishlist({
                          id: product.id,
                          name: product.name,
                          price: product.price,
                          image: product.image,
                          unit: product.unit,
                          farmerId: product.farmerId,
                          farmerName: product.farmerName,
                        })
                      }
                      size="sm"
                      className="absolute top-2 right-2"
                    />
                  </div>
                </Link>
                <div className="p-3">
                  <Link to={`/products/${product.id}`}>
                    <h3 className="font-medium text-sm text-foreground line-clamp-1">
                      {product.name}
                    </h3>
                  </Link>
                  <div className="flex items-center gap-1 mt-1">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    <span className="text-xs text-muted-foreground">
                      {product.rating}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <div>
                      <span className="font-bold text-primary">
                        ₹{product.price}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        /{product.unit}
                      </span>
                    </div>
                    <motion.div whileTap={{ scale: 0.9 }}>
                      <Button
                        variant="cart"
                        size="icon-sm"
                        onClick={() =>
                          addToCart({
                            id: product.id,
                            name: product.name,
                            price: product.price,
                            image: product.image,
                            unit: product.unit,
                            farmerId: product.farmerId,
                            farmerName: product.farmerName,
                          })
                        }
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </motion.div>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Desktop - Grid */}
        <StaggerContainer className="hidden md:grid grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6">
          {products.map((product) => (
            <StaggerItem key={product.id}>
              <motion.div
                whileHover={{ y: -4 }}
                transition={{ duration: 0.2 }}
              >
                <Card variant="product" className="group relative">
                  <Link to={`/products/${product.id}`}>
                    <div className="relative aspect-square overflow-hidden">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      {product.organic && (
                        <Badge variant="organic" className="absolute top-3 left-3">
                          Organic
                        </Badge>
                      )}
                      <WishlistButton
                        isActive={isInWishlist(product.id)}
                        onClick={() =>
                          toggleWishlist({
                            id: product.id,
                            name: product.name,
                            price: product.price,
                            image: product.image,
                            unit: product.unit,
                            farmerId: product.farmerId,
                            farmerName: product.farmerName,
                          })
                        }
                        className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity"
                      />
                    </div>
                  </Link>
                  <div className="p-4">
                    <Link to={`/products/${product.id}`}>
                      <h3 className="font-medium text-foreground group-hover:text-primary transition-colors">
                        {product.name}
                      </h3>
                    </Link>
                    <p className="text-xs text-muted-foreground mt-1">
                      {product.farmerName}
                    </p>
                    <div className="flex items-center gap-1 mt-2">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      <span className="text-sm text-muted-foreground">
                        {product.rating} ({product.reviews})
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <div>
                        <span className="text-lg font-bold text-primary">
                          ₹{product.price}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          /{product.unit}
                        </span>
                      </div>
                      <motion.div whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.1 }}>
                        <Button
                          variant="cart"
                          size="icon"
                          onClick={() =>
                            addToCart({
                              id: product.id,
                              name: product.name,
                              price: product.price,
                              image: product.image,
                              unit: product.unit,
                              farmerId: product.farmerId,
                              farmerName: product.farmerName,
                            })
                          }
                        >
                          <Plus className="h-5 w-5" />
                        </Button>
                      </motion.div>
                    </div>
                  </div>
                </Card>
              </motion.div>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}
