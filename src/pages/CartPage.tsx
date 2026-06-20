import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Layout } from "@/components/layout/Layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DeliveryProgress } from "@/components/ui/delivery-progress";
import { EmptyState } from "@/components/ui/empty-state";
import { Minus, Plus, Trash2, ArrowRight } from "lucide-react";
import { useCart } from "@/contexts/CartContext";

const FREE_DELIVERY_THRESHOLD = 500;

export default function CartPage() {
  const { items, updateQuantity, removeFromCart, totalPrice, totalItems } =
    useCart();

  if (items.length === 0) {
    return (
      <Layout>
        <EmptyState
          variant="cart"
          title="Your cart is empty"
          description="Looks like you haven't added any products yet. Start shopping to fill your cart with farm-fresh goodness!"
          actionLabel="Start Shopping"
          actionPath="/products"
        />
      </Layout>
    );
  }

  const savings = 25; // Simulated savings in INR

  return (
    <Layout>
      <div className="container mx-auto px-4 py-6">
        <motion.h1
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-2xl md:text-3xl font-bold text-foreground mb-6"
        >
          Shopping Cart
          <span className="text-muted-foreground font-normal text-lg ml-2">
            ({totalItems} items)
          </span>
        </motion.h1>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            {/* Delivery Progress */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="p-4">
                <DeliveryProgress
                  currentAmount={totalPrice}
                  freeDeliveryThreshold={FREE_DELIVERY_THRESHOLD}
                />
              </Card>
            </motion.div>

            <AnimatePresence mode="popLayout">
              {items.map((item, index) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -100, height: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className="p-4 overflow-hidden">
                    <div className="flex gap-4">
                      <motion.img
                        src={item.image}
                        alt={item.name}
                        className="w-20 h-20 md:w-24 md:h-24 rounded-xl object-cover"
                        whileHover={{ scale: 1.05 }}
                        transition={{ duration: 0.2 }}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-semibold text-foreground">
                              {item.name}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                              {item.farmerName}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              ₹{item.price}/{item.unit}
                            </p>
                          </div>
                          <motion.div whileTap={{ scale: 0.9 }}>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => removeFromCart(item.id)}
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </motion.div>
                        </div>
                        <div className="flex items-center justify-between mt-3">
                          <div className="flex items-center gap-2 bg-secondary rounded-lg">
                            <motion.div whileTap={{ scale: 0.9 }}>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() =>
                                  updateQuantity(item.id, item.quantity - 1)
                                }
                              >
                                <Minus className="h-4 w-4" />
                              </Button>
                            </motion.div>
                            <motion.span
                              key={item.quantity}
                              initial={{ scale: 1.3 }}
                              animate={{ scale: 1 }}
                              className="w-8 text-center font-medium"
                            >
                              {item.quantity}
                            </motion.span>
                            <motion.div whileTap={{ scale: 0.9 }}>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() =>
                                  updateQuantity(item.id, item.quantity + 1)
                                }
                              >
                                <Plus className="h-4 w-4" />
                              </Button>
                            </motion.div>
                          </div>
                          <motion.span
                            key={item.price * item.quantity}
                            initial={{ scale: 1.1, color: "hsl(var(--accent))" }}
                            animate={{ scale: 1, color: "hsl(var(--primary))" }}
                            className="font-bold text-primary"
                          >
                            ₹{(item.price * item.quantity).toFixed(0)}
                          </motion.span>
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="p-6 sticky top-24">
                <h2 className="text-lg font-bold text-foreground mb-4">
                  Order Summary
                </h2>

                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium">₹{totalPrice.toFixed(0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Delivery Fee</span>
                    <span className="font-medium text-primary">
                      {totalPrice >= FREE_DELIVERY_THRESHOLD ? "Free" : "₹39"}
                    </span>
                  </div>
                  {savings > 0 && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="flex justify-between text-accent"
                    >
                      <span>You're saving</span>
                      <span className="font-medium">-₹{savings.toFixed(0)}</span>
                    </motion.div>
                  )}
                  <div className="border-t border-border pt-3">
                    <div className="flex justify-between text-lg">
                      <span className="font-bold">Total</span>
                      <motion.span
                        key={totalPrice}
                        initial={{ scale: 1.1 }}
                        animate={{ scale: 1 }}
                        className="font-bold text-primary"
                      >
                        ₹
                        {(
                          totalPrice +
                          (totalPrice >= FREE_DELIVERY_THRESHOLD ? 0 : 39) -
                          savings
                        ).toFixed(0)}
                      </motion.span>
                    </div>
                  </div>
                </div>

                <Link to="/checkout">
                  <motion.div whileTap={{ scale: 0.98 }}>
                    <Button variant="hero" size="lg" className="w-full mt-6">
                      Proceed to Checkout
                      <ArrowRight className="h-5 w-5 ml-2" />
                    </Button>
                  </motion.div>
                </Link>

                <p className="text-xs text-center text-muted-foreground mt-4">
                  Delivery within 24 hours of order confirmation
                </p>
              </Card>
            </motion.div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
