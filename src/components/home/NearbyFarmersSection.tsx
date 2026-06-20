import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Star, MapPin, Leaf } from "lucide-react";
import { getPublicFarmers, type PublicFarmer } from "@/services/farmers";

export function NearbyFarmersSection() {
  const [farmers, setFarmers] = useState<PublicFarmer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFarmers = async () => {
      try {
        const result = await getPublicFarmers({ limit: 6, sort: "rating" });
        setFarmers(result.farmers);
      } catch (error) {
        console.error("Failed to fetch nearby farmers:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchFarmers();
  }, []);

  // Don't render section if there are no farmers and not loading
  if (!loading && farmers.length === 0) return null;

  return (
    <section className="py-6 md:py-12">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between mb-4 md:mb-6">
          <div>
            <h2 className="text-lg md:text-2xl font-bold text-foreground">
              Nearby Farmers
            </h2>
            <p className="text-sm text-muted-foreground mt-1 hidden md:block">
              Fresh produce from local farms near you
            </p>
          </div>
          <Link
            to="/farmers"
            className="text-sm font-medium text-primary hover:underline"
          >
            View All
          </Link>
        </div>

        {/* Loading State */}
        {loading && (
          <>
            {/* Mobile skeleton */}
            <div className="md:hidden flex gap-3 overflow-x-auto hide-scrollbar pb-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex-shrink-0 w-60">
                  <Card variant="farmer">
                    <div className="flex gap-3 p-3">
                      <Skeleton className="w-16 h-16 rounded-xl shrink-0" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                        <Skeleton className="h-3 w-2/3" />
                      </div>
                    </div>
                  </Card>
                </div>
              ))}
            </div>
            {/* Desktop skeleton */}
            <div className="hidden md:grid grid-cols-3 gap-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <Card variant="farmer" key={i}>
                  <div className="flex gap-4 p-5">
                    <Skeleton className="w-24 h-24 rounded-2xl shrink-0" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-5 w-3/4" />
                      <Skeleton className="h-4 w-1/2" />
                      <Skeleton className="h-4 w-2/3" />
                      <div className="flex gap-2 pt-1">
                        <Skeleton className="h-5 w-16 rounded-full" />
                        <Skeleton className="h-5 w-16 rounded-full" />
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </>
        )}

        {/* Loaded content */}
        {!loading && farmers.length > 0 && (
          <>
            {/* Mobile - Horizontal Scroll */}
            <div className="md:hidden flex gap-3 overflow-x-auto hide-scrollbar pb-2">
              {farmers.map((farmer) => (
                <Link
                  key={farmer.id}
                  to={`/farmers/${farmer.id}`}
                  className="flex-shrink-0 w-60"
                >
                  <Card variant="farmer" className="h-full">
                    <div className="flex gap-3 p-3">
                      {farmer.avatar_url ? (
                        <img
                          src={farmer.avatar_url}
                          alt={farmer.farm_name}
                          className="w-16 h-16 rounded-xl object-cover"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center shrink-0">
                          <span className="text-lg font-bold text-primary/40">
                            {farmer.farm_name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-sm text-foreground truncate">
                            {farmer.farm_name}
                          </h3>
                          {farmer.is_verified && (
                            <Badge variant="organic" className="text-[10px] px-1.5 py-0">
                              ✓
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-1 mt-1">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          <span className="text-xs text-muted-foreground">
                            {farmer.avg_rating?.toFixed(1) || "0.0"} ({farmer.total_reviews})
                          </span>
                        </div>
                        {farmer.city && (
                          <div className="flex items-center gap-1 mt-1 text-muted-foreground">
                            <MapPin className="h-3 w-3" />
                            <span className="text-xs">{farmer.city}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>

            {/* Desktop - Grid */}
            <div className="hidden md:grid grid-cols-3 gap-6">
              {farmers.map((farmer) => (
                <Link key={farmer.id} to={`/farmers/${farmer.id}`}>
                  <Card variant="farmer" className="h-full group">
                    <div className="flex gap-4 p-5">
                      {farmer.avatar_url ? (
                        <img
                          src={farmer.avatar_url}
                          alt={farmer.farm_name}
                          className="w-24 h-24 rounded-2xl object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-300">
                          <span className="text-3xl font-bold text-primary/30">
                            {farmer.farm_name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                      )}
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-lg text-foreground group-hover:text-primary transition-colors">
                            {farmer.farm_name}
                          </h3>
                          {farmer.is_verified && (
                            <Badge variant="organic">Verified</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-2">
                          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                          <span className="text-sm text-muted-foreground">
                            {farmer.avg_rating?.toFixed(1) || "0.0"} ({farmer.total_reviews} review{farmer.total_reviews !== 1 ? "s" : ""})
                          </span>
                        </div>
                        {farmer.city && (
                          <div className="flex items-center gap-2 mt-2 text-muted-foreground">
                            <MapPin className="h-4 w-4 text-primary" />
                            <span className="text-sm">{farmer.city}</span>
                          </div>
                        )}
                        <div className="flex flex-wrap gap-2 mt-3">
                          {farmer.is_organic && (
                            <Badge className="bg-green-600/90 text-white border-0 text-xs">
                              <Leaf className="h-3 w-3 mr-1" />
                              Organic
                            </Badge>
                          )}
                          {(farmer.specializations || []).slice(0, 2).map((spec) => (
                            <Badge key={spec} variant="secondary">
                              {spec}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
