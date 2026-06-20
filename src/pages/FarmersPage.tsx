import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Star,
  MapPin,
  Search,
  Leaf,
  ShoppingBag,
  SlidersHorizontal,
  X,
  Users,
} from "lucide-react";
import { getPublicFarmers, type PublicFarmer, type PaginationInfo } from "@/services/farmers";

export default function FarmersPage() {
  const [farmers, setFarmers] = useState<PublicFarmer[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [organicOnly, setOrganicOnly] = useState(false);
  const [sort, setSort] = useState<"rating" | "reviews" | "orders" | "newest">("rating");
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchFarmers = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getPublicFarmers({
        page,
        limit: 12,
        search: debouncedSearch || undefined,
        is_organic: organicOnly || undefined,
        sort,
      });
      setFarmers(result.farmers);
      setPagination(result.pagination);
    } catch (error) {
      console.error("Failed to fetch farmers:", error);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, organicOnly, sort]);

  useEffect(() => {
    fetchFarmers();
  }, [fetchFarmers]);

  const handleOrganicToggle = () => {
    setOrganicOnly((prev) => !prev);
    setPage(1);
  };

  const handleSortChange = (newSort: typeof sort) => {
    setSort(newSort);
    setPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setOrganicOnly(false);
    setSort("rating");
    setPage(1);
  };

  const hasActiveFilters = debouncedSearch || organicOnly || sort !== "rating";

  return (
    <Layout>
      <div className="container mx-auto px-4 py-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">
            Local Farmers
          </h1>
          <p className="text-muted-foreground mt-1">
            Connect directly with verified farmers near you
          </p>
        </div>

        {/* Search + Filters Bar */}
        <div className="sticky top-0 md:static z-40 bg-background/95 backdrop-blur-sm -mx-4 px-4 py-3 md:py-0 md:bg-transparent md:backdrop-blur-none md:mx-0 mb-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Search farmers by name, city..."
                className="pl-12"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Button
              variant={showFilters ? "default" : "outline"}
              size="icon"
              onClick={() => setShowFilters((prev) => !prev)}
              className="shrink-0"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </Button>
          </div>

          {/* Filter Chips */}
          {showFilters && (
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <Button
                variant={organicOnly ? "default" : "outline"}
                size="sm"
                onClick={handleOrganicToggle}
                className="gap-1.5"
              >
                <Leaf className="h-3.5 w-3.5" />
                Organic Only
              </Button>

              <div className="h-6 w-px bg-border mx-1" />

              <span className="text-xs text-muted-foreground">Sort:</span>
              {(
                [
                  { value: "rating", label: "Top Rated" },
                  { value: "reviews", label: "Most Reviewed" },
                  { value: "orders", label: "Most Popular" },
                  { value: "newest", label: "Newest" },
                ] as const
              ).map((s) => (
                <Button
                  key={s.value}
                  variant={sort === s.value ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleSortChange(s.value)}
                >
                  {s.label}
                </Button>
              ))}

              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1 text-muted-foreground">
                  <X className="h-3.5 w-3.5" />
                  Clear
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Results count */}
        {!loading && pagination && (
          <p className="text-sm text-muted-foreground mb-4">
            {pagination.total} farmer{pagination.total !== 1 ? "s" : ""} found
          </p>
        )}

        {/* Loading Skeletons */}
        {loading && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card variant="farmer" key={i} className="overflow-hidden">
                <Skeleton className="h-48 w-full rounded-none" />
                <div className="p-4 space-y-3">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-1/2" />
                  <div className="flex gap-2">
                    <Skeleton className="h-5 w-16 rounded-full" />
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && farmers.length === 0 && (
          <EmptyState
            icon={Users}
            variant="search"
            title="No farmers found"
            description={
              debouncedSearch
                ? `No verified farmers match "${debouncedSearch}". Try a different search.`
                : "No verified farmers available at the moment. Check back soon!"
            }
            actionLabel={hasActiveFilters ? "Clear Filters" : undefined}
            onAction={hasActiveFilters ? clearFilters : undefined}
          />
        )}

        {/* Farmers Grid */}
        {!loading && farmers.length > 0 && (
          <>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {farmers.map((farmer) => (
                <Link key={farmer.id} to={`/farmers/${farmer.id}`}>
                  <Card variant="farmer" className="h-full group">
                    {/* Cover / Avatar area */}
                    <div className="relative h-48 overflow-hidden bg-gradient-to-br from-primary/10 to-accent/10">
                      {farmer.avatar_url ? (
                        <img
                          src={farmer.avatar_url}
                          alt={farmer.farm_name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <span className="text-5xl font-bold text-primary/20">
                            {farmer.farm_name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 to-transparent" />
                      <div className="absolute bottom-4 left-4 right-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-lg text-card">
                            {farmer.farm_name}
                          </h3>
                          {farmer.is_verified && (
                            <Badge variant="organic">✓ Verified</Badge>
                          )}
                          {farmer.is_organic && (
                            <Badge className="bg-green-600/90 text-white border-0 text-xs">
                              <Leaf className="h-3 w-3 mr-1" />
                              Organic
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="p-4">
                      {farmer.farm_description && (
                        <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                          {farmer.farm_description}
                        </p>
                      )}

                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                          <span className="text-sm font-medium">
                            {farmer.avg_rating?.toFixed(1) || "0.0"}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            ({farmer.total_reviews} review{farmer.total_reviews !== 1 ? "s" : ""})
                          </span>
                        </div>
                        {farmer.city && (
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <MapPin className="h-4 w-4 text-primary" />
                            <span className="text-sm">{farmer.city}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex flex-wrap gap-2">
                          {(farmer.specializations || []).slice(0, 3).map((spec) => (
                            <Badge key={spec} variant="secondary">
                              {spec}
                            </Badge>
                          ))}
                        </div>
                        {farmer.product_count > 0 && (
                          <div className="flex items-center gap-1 text-muted-foreground ml-2 shrink-0">
                            <ShoppingBag className="h-3.5 w-3.5" />
                            <span className="text-xs">{farmer.product_count}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>

            {/* Pagination */}
            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-8">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground px-4">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
