import { motion } from "framer-motion";
import { X, Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface FilterChip {
  id: string;
  label: string;
  active: boolean;
}

interface FilterChipsProps {
  filters: FilterChip[];
  onToggle: (id: string) => void;
  onClear?: () => void;
  className?: string;
}

export function FilterChips({ filters, onToggle, onClear, className }: FilterChipsProps) {
  const activeCount = filters.filter((f) => f.active).length;

  return (
    <div className={cn("flex items-center gap-2 overflow-x-auto hide-scrollbar", className)}>
      {activeCount > 0 && onClear && (
        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          onClick={onClear}
          className="flex-shrink-0 flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-destructive/10 text-destructive rounded-full hover:bg-destructive/20 transition-colors"
        >
          <X className="h-3 w-3" />
          Clear ({activeCount})
        </motion.button>
      )}

      {filters.map((filter) => (
        <motion.button
          key={filter.id}
          layout
          whileTap={{ scale: 0.95 }}
          onClick={() => onToggle(filter.id)}
          className={cn(
            "flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-full border transition-all duration-200",
            filter.active
              ? "bg-primary text-primary-foreground border-primary shadow-soft"
              : "bg-card text-foreground border-border hover:border-primary/50"
          )}
        >
          {filter.active && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
            >
              <Check className="h-3 w-3" />
            </motion.span>
          )}
          {filter.label}
        </motion.button>
      ))}
    </div>
  );
}
