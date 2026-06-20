import { motion } from "framer-motion";
import { Sun, Moon, Sunrise, Sunset } from "lucide-react";
import { cn } from "@/lib/utils";

interface TimeBannerProps {
  className?: string;
}

function getTimeOfDay(): "morning" | "afternoon" | "evening" | "night" {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

const timeConfig = {
  morning: {
    icon: Sunrise,
    greeting: "Good Morning!",
    message: "Fresh vegetables picked at dawn",
    suggestion: "Perfect for: Salads, Green Smoothies",
    gradient: "from-amber-400/20 via-orange-300/10 to-transparent",
    iconColor: "text-amber-500",
  },
  afternoon: {
    icon: Sun,
    greeting: "Good Afternoon!",
    message: "Farm-fresh fruits for your snacks",
    suggestion: "Perfect for: Fruit Bowls, Fresh Juices",
    gradient: "from-yellow-400/20 via-amber-300/10 to-transparent",
    iconColor: "text-yellow-500",
  },
  evening: {
    icon: Sunset,
    greeting: "Good Evening!",
    message: "Premium dairy for dinner prep",
    suggestion: "Perfect for: Cheese, Fresh Milk, Yogurt",
    gradient: "from-orange-500/20 via-rose-400/10 to-transparent",
    iconColor: "text-orange-500",
  },
  night: {
    icon: Moon,
    greeting: "Good Night!",
    message: "Plan tomorrow's fresh meals",
    suggestion: "Schedule delivery for morning freshness",
    gradient: "from-indigo-500/20 via-purple-400/10 to-transparent",
    iconColor: "text-indigo-400",
  },
};

export function TimeBanner({ className }: TimeBannerProps) {
  const timeOfDay = getTimeOfDay();
  const config = timeConfig[timeOfDay];
  const Icon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "relative overflow-hidden rounded-2xl bg-card shadow-soft p-4",
        className
      )}
    >
      {/* Background gradient */}
      <div
        className={cn(
          "absolute inset-0 bg-gradient-to-r",
          config.gradient
        )}
      />

      <div className="relative flex items-center gap-4">
        <motion.div
          animate={{ rotate: [0, 5, -5, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          className={cn("p-3 rounded-xl bg-card shadow-soft", config.iconColor)}
        >
          <Icon className="h-6 w-6" />
        </motion.div>

        <div className="flex-1">
          <h3 className="font-semibold text-foreground">{config.greeting}</h3>
          <p className="text-sm text-muted-foreground">{config.message}</p>
          <p className="text-xs text-primary mt-1">{config.suggestion}</p>
        </div>
      </div>
    </motion.div>
  );
}
