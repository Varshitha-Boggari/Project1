import { motion } from "framer-motion";
import { Truck } from "lucide-react";
import { cn } from "@/lib/utils";

interface DeliveryProgressProps {
  currentAmount: number;
  freeDeliveryThreshold: number;
  className?: string;
}

export function DeliveryProgress({
  currentAmount,
  freeDeliveryThreshold,
  className,
}: DeliveryProgressProps) {
  const progress = Math.min((currentAmount / freeDeliveryThreshold) * 100, 100);
  const remaining = Math.max(freeDeliveryThreshold - currentAmount, 0);
  const hasFreeDelivery = progress >= 100;

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-2">
          <Truck className={cn("h-4 w-4", hasFreeDelivery ? "text-primary" : "text-muted-foreground")} />
          {hasFreeDelivery ? (
            <span className="font-medium text-primary">Free delivery unlocked! 🎉</span>
          ) : (
            <span className="text-muted-foreground">
              Add <span className="font-semibold text-foreground">₹{remaining.toFixed(0)}</span> for free delivery
            </span>
          )}
        </div>
        <span className="text-xs text-muted-foreground">
          ₹{currentAmount.toFixed(0)} / ₹{freeDeliveryThreshold.toFixed(0)}
        </span>
      </div>

      <div className="h-2 bg-secondary rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className={cn(
            "h-full rounded-full",
            hasFreeDelivery
              ? "bg-gradient-to-r from-primary to-accent"
              : "bg-primary"
          )}
        />
      </div>
    </div>
  );
}
