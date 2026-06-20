import { cn } from "@/lib/utils";

interface SkeletonCardProps {
  className?: string;
  variant?: "product" | "farmer" | "category";
}

export function SkeletonCard({ className, variant = "product" }: SkeletonCardProps) {
  if (variant === "category") {
    return (
      <div className={cn("flex-shrink-0", className)}>
        <div className="w-20 flex flex-col items-center gap-2">
          <div className="w-16 h-16 rounded-2xl bg-muted animate-pulse" />
          <div className="w-12 h-3 rounded bg-muted animate-pulse" />
        </div>
      </div>
    );
  }

  if (variant === "farmer") {
    return (
      <div className={cn("rounded-2xl bg-card shadow-soft p-4", className)}>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-muted animate-pulse" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-2/3 rounded bg-muted animate-pulse" />
            <div className="h-3 w-1/2 rounded bg-muted animate-pulse" />
            <div className="h-3 w-1/4 rounded bg-muted animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("rounded-2xl bg-card shadow-soft overflow-hidden", className)}>
      <div className="aspect-square bg-muted animate-pulse" />
      <div className="p-3 space-y-2">
        <div className="h-4 w-3/4 rounded bg-muted animate-pulse" />
        <div className="h-3 w-1/2 rounded bg-muted animate-pulse" />
        <div className="flex items-center justify-between mt-2">
          <div className="h-5 w-16 rounded bg-muted animate-pulse" />
          <div className="h-8 w-8 rounded-full bg-muted animate-pulse" />
        </div>
      </div>
    </div>
  );
}

export function SkeletonGrid({ count = 6, variant = "product" }: { count?: number; variant?: "product" | "farmer" }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} variant={variant} />
      ))}
    </div>
  );
}
