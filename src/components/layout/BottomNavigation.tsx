import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Home, Search, ShoppingCart, User, Heart } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { cn } from "@/lib/utils";
import { useRef, useEffect, useState } from "react";

const navItems = [
  { icon: Home, label: "Home", path: "/" },
  { icon: Search, label: "Browse", path: "/products" },
  { icon: Heart, label: "Wishlist", path: "/wishlist" },
  { icon: ShoppingCart, label: "Cart", path: "/cart" },
  { icon: User, label: "Profile", path: "/profile" },
];

export function BottomNavigation() {
  const location = useLocation();
  const { totalItems } = useCart();
  const navRef = useRef<HTMLDivElement>(null);
  const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 32 });

  // Find active index
  const activeIndex = navItems.findIndex(item => item.path === location.pathname);

  // Update indicator position when active tab changes
  useEffect(() => {
    if (navRef.current && activeIndex >= 0) {
      const navElement = navRef.current;
      const activeLink = navElement.children[activeIndex] as HTMLElement;
      
      if (activeLink) {
        const linkRect = activeLink.getBoundingClientRect();
        const navRect = navElement.getBoundingClientRect();
        const centerX = linkRect.left - navRect.left + linkRect.width / 2;
        
        setIndicatorStyle({
          left: centerX - 16, // 16 = half of indicator width (32px / 2)
          width: 32,
        });
      }
    }
  }, [activeIndex, location.pathname]);

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-lg border-t border-border shadow-elevated md:hidden">
      {/* Active indicator bar */}
      {activeIndex >= 0 && (
        <motion.div
          className="absolute top-0 h-0.5 bg-primary rounded-full"
          initial={false}
          animate={{
            left: indicatorStyle.left,
            width: indicatorStyle.width,
          }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
        />
      )}
      
      <div ref={navRef} className="flex items-center justify-around h-16 pb-safe-bottom">
        {navItems.map(({ icon: Icon, label, path }) => {
          const isActive = location.pathname === path;
          const isCart = path === "/cart";

          return (
            <Link
              key={path}
              to={path}
              className={cn(
                "flex flex-col items-center justify-center gap-1 px-3 py-2 rounded-lg transition-colors relative",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <motion.div
                className="relative"
                whileTap={{ scale: 0.9 }}
                transition={{ type: "spring", stiffness: 400, damping: 17 }}
              >
                <Icon className={cn("h-5 w-5", isActive && "stroke-[2.5]")} />
                {isCart && totalItems > 0 && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute -top-1.5 -right-1.5 h-4 w-4 flex items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-bold"
                  >
                    {totalItems > 9 ? "9+" : totalItems}
                  </motion.span>
                )}
              </motion.div>
              <span className={cn("text-[10px] font-medium", isActive && "font-semibold")}>
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
