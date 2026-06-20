import { motion, AnimatePresence } from "framer-motion";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";

interface WishlistButtonProps {
  isActive: boolean;
  onClick: () => void;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function WishlistButton({ isActive, onClick, className, size = "md" }: WishlistButtonProps) {
  const sizeClasses = {
    sm: "h-8 w-8",
    md: "h-10 w-10",
    lg: "h-12 w-12",
  };

  const iconSizes = {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6",
  };

  return (
    <motion.button
      whileTap={{ scale: 0.9 }}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      }}
      className={cn(
        "relative flex items-center justify-center rounded-full transition-colors",
        isActive
          ? "bg-destructive/10"
          : "bg-card/80 backdrop-blur-sm hover:bg-card",
        sizeClasses[size],
        className
      )}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={isActive ? "active" : "inactive"}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          exit={{ scale: 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
        >
          <Heart
            className={cn(
              iconSizes[size],
              isActive
                ? "fill-destructive text-destructive"
                : "text-muted-foreground"
            )}
          />
        </motion.div>
      </AnimatePresence>

      {/* Ripple effect */}
      <AnimatePresence>
        {isActive && (
          <>
            <motion.span
              initial={{ scale: 0, opacity: 0.5 }}
              animate={{ scale: 2, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="absolute inset-0 rounded-full bg-destructive/40"
            />
            <motion.span
              initial={{ scale: 0, opacity: 0.3 }}
              animate={{ scale: 2.5, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="absolute inset-0 rounded-full bg-destructive/30"
            />
          </>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
