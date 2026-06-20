import { motion } from "framer-motion";
import { LucideIcon, ShoppingBag, Search, Heart, Package } from "lucide-react";
import { Button } from "./button";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionPath?: string;
  onAction?: () => void;
  className?: string;
  variant?: "cart" | "search" | "wishlist" | "orders" | "default";
}

const variantConfig = {
  cart: {
    icon: ShoppingBag,
    gradient: "from-primary/10 to-accent/10",
  },
  search: {
    icon: Search,
    gradient: "from-secondary to-muted",
  },
  wishlist: {
    icon: Heart,
    gradient: "from-red-50 to-rose-50 dark:from-red-900/20 dark:to-rose-900/20",
  },
  orders: {
    icon: Package,
    gradient: "from-primary/10 to-secondary",
  },
  default: {
    icon: Package,
    gradient: "from-secondary to-muted",
  },
};

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  actionPath,
  onAction,
  className,
  variant = "default",
}: EmptyStateProps) {
  const config = variantConfig[variant];
  const Icon = icon || config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("flex flex-col items-center justify-center py-12 px-4 text-center", className)}
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 200, delay: 0.1 }}
        className={cn(
          "w-24 h-24 rounded-full flex items-center justify-center mb-6 bg-gradient-to-br",
          config.gradient
        )}
      >
        <Icon className="h-10 w-10 text-muted-foreground" />
      </motion.div>

      <motion.h3
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="text-xl font-semibold text-foreground mb-2"
      >
        {title}
      </motion.h3>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="text-muted-foreground max-w-sm mb-6"
      >
        {description}
      </motion.p>

      {(actionLabel && (actionPath || onAction)) && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          {actionPath ? (
            <Link to={actionPath}>
              <Button variant="hero" size="lg">
                {actionLabel}
              </Button>
            </Link>
          ) : (
            <Button variant="hero" size="lg" onClick={onAction}>
              {actionLabel}
            </Button>
          )}
        </motion.div>
      )}
    </motion.div>
  );
}
