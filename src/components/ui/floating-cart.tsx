import { motion, AnimatePresence } from "framer-motion";
import { ShoppingCart, ChevronUp } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { Button } from "./button";
import { Link } from "react-router-dom";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function FloatingCart() {
  const { items, totalItems, totalPrice } = useCart();
  const [expanded, setExpanded] = useState(false);

  if (totalItems === 0) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="fixed bottom-20 left-4 right-4 z-40 md:hidden"
      >
        <motion.div
          layout
          className="bg-primary rounded-2xl shadow-elevated overflow-hidden"
        >
          {/* Expanded Preview */}
          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="border-b border-primary-foreground/20"
              >
                <div className="p-3 space-y-2 max-h-48 overflow-y-auto">
                  {items.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 bg-primary-foreground/10 rounded-xl p-2"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-10 h-10 rounded-lg object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-primary-foreground truncate">
                          {item.name}
                        </p>
                        <p className="text-xs text-primary-foreground/70">
                          {item.quantity} × ₹{item.price}
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-primary-foreground">
                        ₹{(item.price * item.quantity).toFixed(0)}
                      </span>
                    </div>
                  ))}
                  {items.length > 3 && (
                    <p className="text-xs text-center text-primary-foreground/70">
                      +{items.length - 3} more items
                    </p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Main Bar */}
          <div className="flex items-center gap-3 p-3">
            <button
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-2 flex-1"
            >
              <div className="relative">
                <ShoppingCart className="h-6 w-6 text-primary-foreground" />
                <span className="absolute -top-1 -right-1 h-4 w-4 flex items-center justify-center rounded-full bg-accent text-accent-foreground text-[10px] font-bold">
                  {totalItems}
                </span>
              </div>
              <div className="text-left">
                <p className="text-xs text-primary-foreground/70">
                  {totalItems} item{totalItems !== 1 ? "s" : ""}
                </p>
                <p className="text-base font-bold text-primary-foreground">
                  ₹{totalPrice.toFixed(0)}
                </p>
              </div>
              <ChevronUp
                className={cn(
                  "h-4 w-4 text-primary-foreground/70 transition-transform",
                  expanded && "rotate-180"
                )}
              />
            </button>
            <Link to="/cart">
              <Button
                variant="secondary"
                size="sm"
                className="bg-primary-foreground text-primary font-semibold shadow-soft"
              >
                View Cart
              </Button>
            </Link>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
