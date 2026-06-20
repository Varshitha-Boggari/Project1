import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollReveal } from "@/components/ui/motion";
import { Plus, Clock, X } from "lucide-react";
import { useRecentlyViewed } from "@/contexts/RecentlyViewedContext";
import { useCart } from "@/contexts/CartContext";
import { getProductById } from "@/services/products";

export function RecentlyViewedSection() {
  const { items, removeFromRecentlyViewed } = useRecentlyViewed();
  const { addToCart } = useCart();
  const hasValidated = useRef(false);

  useEffect(() => {
    if (hasValidated.current || items.length === 0) return;
    hasValidated.current = true;

    items.forEach((item) => {
      getProductById(item.id).catch((err: any) => {
        if (err.response?.status === 404 || err.message?.includes("not found")) {
          removeFromRecentlyViewed(item.id);
        }
      });
    });
  }, [items, removeFromRecentlyViewed]);

  if (items.length === 0) return null;

  return (
    <section className="py-6 md:py-8">
      <div className="container mx-auto px-4">
        <ScrollReveal>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-muted-foreground" />
              <h2 className="text-lg md:text-xl font-bold text-foreground">
                Recently Viewed
              </h2>
            </div>
          </div>
        </ScrollReveal>

        <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-2">
          {items.map((item, index) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="flex-shrink-0 w-32"
            >
              <Card variant="product" className="relative group">
                <button
                  type="button"
                  onClick={() => removeFromRecentlyViewed(item.id)}
                  className="absolute top-1.5 right-1.5 z-20 p-1 rounded-full bg-background/90 hover:bg-background text-muted-foreground hover:text-foreground shadow-soft transition-all duration-200"
                  title="Remove from recently viewed"
                >
                  <X className="h-3 w-3" />
                </button>
                <Link to={`/products/${item.id}`}>
                  <div className="relative aspect-square overflow-hidden rounded-t-2xl">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </Link>
                <div className="p-2">
                  <Link to={`/products/${item.id}`}>
                    <h3 className="font-medium text-xs text-foreground line-clamp-1">
                      {item.name}
                    </h3>
                  </Link>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-sm font-bold text-primary">
                      ₹{item.price}
                    </span>
                    <motion.div whileTap={{ scale: 0.9 }}>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="h-6 w-6"
                        onClick={() =>
                          addToCart({
                            id: item.id,
                            name: item.name,
                            price: item.price,
                            image: item.image,
                            unit: item.unit,
                            farmerId: "",
                            farmerName: "",
                          })
                        }
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </motion.div>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
