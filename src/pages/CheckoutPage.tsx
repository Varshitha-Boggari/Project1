import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Layout } from "@/components/layout/Layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { ScrollReveal } from "@/components/ui/motion";
import { EmptyState } from "@/components/ui/empty-state";
import {
  ArrowLeft,
  MapPin,
  CreditCard,
  Wallet,
  Truck,
  Clock,
  CheckCircle2,
  ShoppingBag,
  Package,
  Check,
} from "lucide-react";
import { useCart } from "@/contexts/CartContext";

const steps = [
  { id: 1, label: "Address", icon: MapPin },
  { id: 2, label: "Delivery", icon: Truck },
  { id: 3, label: "Payment", icon: CreditCard },
  { id: 4, label: "Confirm", icon: Check },
];

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { items, totalPrice, clearCart, totalItems } = useCart();
  const [currentStep, setCurrentStep] = useState(1);
  const [deliveryOption, setDeliveryOption] = useState("same-day");
  const [paymentMethod, setPaymentMethod] = useState("online");
  const [orderPlaced, setOrderPlaced] = useState(false);

  const deliveryFee = deliveryOption === "same-day" ? 49 : 0;
  const total = totalPrice + deliveryFee;

  const handlePlaceOrder = () => {
    setOrderPlaced(true);
    setTimeout(() => {
      clearCart();
      navigate("/");
    }, 3000);
  };

  const nextStep = () => setCurrentStep((prev) => Math.min(prev + 1, 4));
  const prevStep = () => setCurrentStep((prev) => Math.max(prev - 1, 1));

  if (orderPlaced) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-12 text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 15 }}
            className="w-24 h-24 mx-auto rounded-full bg-primary/10 flex items-center justify-center mb-6"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2 }}
            >
              <CheckCircle2 className="h-12 w-12 text-primary" />
            </motion.div>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-2xl font-bold text-foreground mb-2"
          >
            Order Placed Successfully!
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-muted-foreground mb-6"
          >
            Your fresh produce is on its way. You'll receive updates soon.
          </motion.p>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="flex items-center justify-center gap-2 text-sm text-muted-foreground"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full"
            />
            Redirecting to home...
          </motion.div>
        </div>
      </Layout>
    );
  }

  if (items.length === 0) {
    return (
      <Layout>
        <EmptyState
          variant="cart"
          title="Your cart is empty"
          description="Add some products to checkout."
          actionLabel="Continue Shopping"
          actionPath="/products"
        />
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-4 mb-6"
        >
          <motion.div whileTap={{ scale: 0.9 }}>
            <Link to="/cart">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
          </motion.div>
          <h1 className="text-2xl font-bold text-foreground">Checkout</h1>
        </motion.div>

        {/* Progress Steps */}
        <ScrollReveal>
          <div className="mb-8">
            <div className="flex items-center justify-between relative">
              {/* Progress Line */}
              <div className="absolute top-5 left-0 right-0 h-0.5 bg-border" />
              <motion.div
                className="absolute top-5 left-0 h-0.5 bg-primary"
                initial={{ width: "0%" }}
                animate={{ width: `${((currentStep - 1) / 3) * 100}%` }}
                transition={{ duration: 0.3 }}
              />

              {steps.map((step) => (
                <div
                  key={step.id}
                  className="relative flex flex-col items-center z-10"
                >
                  <motion.div
                    animate={{
                      scale: currentStep === step.id ? 1.1 : 1,
                      backgroundColor:
                        currentStep >= step.id
                          ? "hsl(var(--primary))"
                          : "hsl(var(--card))",
                    }}
                    className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${
                      currentStep >= step.id
                        ? "border-primary text-primary-foreground"
                        : "border-border text-muted-foreground"
                    }`}
                  >
                    {currentStep > step.id ? (
                      <Check className="h-5 w-5" />
                    ) : (
                      <step.icon className="h-5 w-5" />
                    )}
                  </motion.div>
                  <span
                    className={`text-xs mt-2 font-medium ${
                      currentStep >= step.id
                        ? "text-primary"
                        : "text-muted-foreground"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </ScrollReveal>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Checkout Form */}
          <div className="lg:col-span-2">
            <AnimatePresence mode="wait">
              {currentStep === 1 && (
                <motion.div
                  key="address"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <Card className="p-6">
                    <h2 className="font-bold text-lg text-foreground mb-4 flex items-center gap-2">
                      <MapPin className="h-5 w-5 text-primary" />
                      Delivery Address
                    </h2>
                    <div className="grid gap-4">
                      <div className="grid md:grid-cols-2 gap-4">
                        <Input placeholder="First Name" />
                        <Input placeholder="Last Name" />
                      </div>
                      <Input placeholder="Street Address" />
                      <div className="grid md:grid-cols-3 gap-4">
                        <Input placeholder="City" />
                        <Input placeholder="State" />
                        <Input placeholder="ZIP Code" />
                      </div>
                      <Input placeholder="Phone Number" />
                    </div>
                    <Button
                      variant="hero"
                      className="w-full mt-6"
                      onClick={nextStep}
                    >
                      Continue to Delivery
                    </Button>
                  </Card>
                </motion.div>
              )}

              {currentStep === 2 && (
                <motion.div
                  key="delivery"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <Card className="p-6">
                    <h2 className="font-bold text-lg text-foreground mb-4 flex items-center gap-2">
                      <Truck className="h-5 w-5 text-primary" />
                      Delivery Options
                    </h2>
                    <RadioGroup
                      value={deliveryOption}
                      onValueChange={setDeliveryOption}
                      className="space-y-3"
                    >
                      <motion.div whileTap={{ scale: 0.99 }}>
                        <div
                          className={`flex items-center space-x-3 p-4 rounded-xl border transition-all ${
                            deliveryOption === "same-day"
                              ? "border-primary bg-primary/5"
                              : "border-border hover:border-primary/50"
                          }`}
                        >
                          <RadioGroupItem value="same-day" id="same-day" />
                          <Label
                            htmlFor="same-day"
                            className="flex-1 cursor-pointer flex items-center justify-between"
                          >
                            <div className="flex items-center gap-3">
                              <Clock className="h-5 w-5 text-primary" />
                              <div>
                                <p className="font-medium">Same Day Delivery</p>
                                <p className="text-sm text-muted-foreground">
                                  Delivered within 4-6 hours
                                </p>
                              </div>
                            </div>
                            <span className="font-semibold text-primary">₹49</span>
                          </Label>
                        </div>
                      </motion.div>
                      <motion.div whileTap={{ scale: 0.99 }}>
                        <div
                          className={`flex items-center space-x-3 p-4 rounded-xl border transition-all ${
                            deliveryOption === "next-day"
                              ? "border-primary bg-primary/5"
                              : "border-border hover:border-primary/50"
                          }`}
                        >
                          <RadioGroupItem value="next-day" id="next-day" />
                          <Label
                            htmlFor="next-day"
                            className="flex-1 cursor-pointer flex items-center justify-between"
                          >
                            <div className="flex items-center gap-3">
                              <Truck className="h-5 w-5 text-muted-foreground" />
                              <div>
                                <p className="font-medium">Next Day Delivery</p>
                                <p className="text-sm text-muted-foreground">
                                  Delivered by tomorrow evening
                                </p>
                              </div>
                            </div>
                            <span className="font-semibold text-primary">Free</span>
                          </Label>
                        </div>
                      </motion.div>
                    </RadioGroup>
                    <div className="flex gap-3 mt-6">
                      <Button variant="outline" onClick={prevStep}>
                        Back
                      </Button>
                      <Button variant="hero" className="flex-1" onClick={nextStep}>
                        Continue to Payment
                      </Button>
                    </div>
                  </Card>
                </motion.div>
              )}

              {currentStep === 3 && (
                <motion.div
                  key="payment"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <Card className="p-6">
                    <h2 className="font-bold text-lg text-foreground mb-4 flex items-center gap-2">
                      <CreditCard className="h-5 w-5 text-primary" />
                      Payment Method
                    </h2>
                    <RadioGroup
                      value={paymentMethod}
                      onValueChange={setPaymentMethod}
                      className="space-y-3"
                    >
                      <motion.div whileTap={{ scale: 0.99 }}>
                        <div
                          className={`flex items-center space-x-3 p-4 rounded-xl border transition-all ${
                            paymentMethod === "online"
                              ? "border-primary bg-primary/5"
                              : "border-border hover:border-primary/50"
                          }`}
                        >
                          <RadioGroupItem value="online" id="online" />
                          <Label
                            htmlFor="online"
                            className="flex-1 cursor-pointer flex items-center gap-3"
                          >
                            <CreditCard className="h-5 w-5 text-primary" />
                            <div>
                              <p className="font-medium">Online Payment</p>
                              <p className="text-sm text-muted-foreground">
                                Credit/Debit Card, UPI, Net Banking
                              </p>
                            </div>
                          </Label>
                        </div>
                      </motion.div>
                      <motion.div whileTap={{ scale: 0.99 }}>
                        <div
                          className={`flex items-center space-x-3 p-4 rounded-xl border transition-all ${
                            paymentMethod === "cod"
                              ? "border-primary bg-primary/5"
                              : "border-border hover:border-primary/50"
                          }`}
                        >
                          <RadioGroupItem value="cod" id="cod" />
                          <Label
                            htmlFor="cod"
                            className="flex-1 cursor-pointer flex items-center gap-3"
                          >
                            <Wallet className="h-5 w-5 text-muted-foreground" />
                            <div>
                              <p className="font-medium">Cash on Delivery</p>
                              <p className="text-sm text-muted-foreground">
                                Pay when you receive your order
                              </p>
                            </div>
                          </Label>
                        </div>
                      </motion.div>
                    </RadioGroup>
                    <div className="flex gap-3 mt-6">
                      <Button variant="outline" onClick={prevStep}>
                        Back
                      </Button>
                      <Button variant="hero" className="flex-1" onClick={nextStep}>
                        Review Order
                      </Button>
                    </div>
                  </Card>
                </motion.div>
              )}

              {currentStep === 4 && (
                <motion.div
                  key="confirm"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <Card className="p-6">
                    <h2 className="font-bold text-lg text-foreground mb-4 flex items-center gap-2">
                      <Package className="h-5 w-5 text-primary" />
                      Review Your Order
                    </h2>
                    <div className="space-y-4">
                      {items.map((item, index) => (
                        <motion.div
                          key={item.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.05 }}
                          className="flex items-center gap-3"
                        >
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-14 h-14 rounded-lg object-cover"
                          />
                          <div className="flex-1">
                            <p className="font-medium">{item.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {item.quantity} x ₹{item.price}
                            </p>
                          </div>
                          <span className="font-semibold">
                            ₹{(item.price * item.quantity).toFixed(0)}
                          </span>
                        </motion.div>
                      ))}
                    </div>
                    <div className="flex gap-3 mt-6">
                      <Button variant="outline" onClick={prevStep}>
                        Back
                      </Button>
                      <motion.div className="flex-1" whileTap={{ scale: 0.98 }}>
                        <Button
                          variant="hero"
                          className="w-full"
                          onClick={handlePlaceOrder}
                        >
                          Place Order - ₹{total.toFixed(0)}
                        </Button>
                      </motion.div>
                    </div>
                  </Card>
                </motion.div>
              )}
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
                <h2 className="font-bold text-lg text-foreground mb-4 flex items-center gap-2">
                  <ShoppingBag className="h-5 w-5 text-primary" />
                  Order Summary
                </h2>

                {/* Items Preview */}
                <div className="flex items-center gap-2 mb-4">
                  <div className="flex -space-x-2">
                    {items.slice(0, 3).map((item) => (
                      <img
                        key={item.id}
                        src={item.image}
                        alt={item.name}
                        className="w-10 h-10 rounded-full border-2 border-card object-cover"
                      />
                    ))}
                    {items.length > 3 && (
                      <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center text-sm font-medium border-2 border-card">
                        +{items.length - 3}
                      </div>
                    )}
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {totalItems} items
                  </span>
                </div>

                <div className="border-t border-border pt-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>₹{totalPrice.toFixed(0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Delivery</span>
                    <span>
                      {deliveryFee === 0 ? (
                        <span className="text-primary font-medium">Free</span>
                      ) : (
                        `₹${deliveryFee.toFixed(0)}`
                      )}
                    </span>
                  </div>
                  <motion.div
                    key={total}
                    initial={{ scale: 1.05 }}
                    animate={{ scale: 1 }}
                    className="flex justify-between text-lg font-bold pt-2 border-t border-border"
                  >
                    <span>Total</span>
                    <span className="text-primary">₹{total.toFixed(0)}</span>
                  </motion.div>
                </div>

                <p className="text-xs text-center text-muted-foreground mt-4">
                  {deliveryOption === "same-day"
                    ? "⚡ Express delivery within 4-6 hours"
                    : "📦 Free delivery by tomorrow evening"}
                </p>
              </Card>
            </motion.div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
