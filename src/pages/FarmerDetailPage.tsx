import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Star,
  MapPin,
  Leaf,
  ArrowLeft,
  Clock,
  Award,
  ShoppingBag,
  Package,
} from "lucide-react";
import {
  getPublicFarmerById,
  type FarmerDetail,
  type FarmerProduct,
} from "@/services/farmers";

export default function FarmerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [farmer, setFarmer] = useState<FarmerDetail | null>(null);
  const [products, setProducts] = useState<FarmerProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    const fetchFarmer = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await getPublicFarmerById(id);
        setFarmer(result.farmer);
        setProducts(result.products);
      } catch (err: any) {
        setError(err.message || "Failed to load farmer details");
      } finally {
        setLoading(false);
      }
    };

    fetchFarmer();
  }, [id]);

  if (loading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-6">
          <Skeleton className="h-8 w-32 mb-6" />
          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-1">
              <Card variant="farmer">
                <Skeleton className="h-48 w-full rounded-t-2xl" />
                <div className="p-6 space-y-3">
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-20 w-full" />
                </div>
              </Card>
            </div>
            <div className="md:col-span-2 space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-28 w-full rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (error || !farmer) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-6">
          <EmptyState
            icon={Package}
            variant="default"
            title="Farmer not found"
            description={error || "This farmer profile is not available."}
            actionLabel="Browse Farmers"
            actionPath="/farmers"
          />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-6">
        {/* Back button */}
        <Link to="/farmers">
          <Button variant="ghost" size="sm" className="gap-2 mb-4">
            <ArrowLeft className="h-4 w-4" />
            Back to Farmers
          </Button>
        </Link>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Farmer Profile Card */}
          <div className="md:col-span-1">
            <Card variant="farmer" className="sticky top-6">
              {/* Avatar / Cover */}
              <div className="relative h-48 overflow-hidden bg-gradient-to-br from-primary/10 to-accent/10 rounded-t-2xl">
                {farmer.avatar_url ? (
                  <img
                    src={farmer.avatar_url}
                    alt={farmer.farm_name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <span className="text-6xl font-bold text-primary/20">
                      {farmer.farm_name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-foreground/50 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="font-bold text-xl text-card">
                      {farmer.farm_name}
                    </h1>
                    {farmer.is_verified && (
                      <Badge variant="organic">✓ Verified</Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-5 space-y-4">
                {/* Rating */}
                <div className="flex items-center gap-2">
                  <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
                  <span className="font-semibold">
                    {farmer.avg_rating?.toFixed(1) || "0.0"}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    ({farmer.total_reviews} review{farmer.total_reviews !== 1 ? "s" : ""})
                  </span>
                </div>

                {/* Location */}
                {(farmer.city || farmer.state) && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <MapPin className="h-4 w-4 text-primary shrink-0" />
                    <span className="text-sm">
                      {[farmer.city, farmer.state].filter(Boolean).join(", ")}
                    </span>
                  </div>
                )}

                {/* Description */}
                {farmer.farm_description && (
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {farmer.farm_description}
                  </p>
                )}

                {/* Stats row */}
                <div className="grid grid-cols-2 gap-3">
                  {farmer.years_of_experience != null && farmer.years_of_experience > 0 && (
                    <div className="flex items-center gap-2 text-sm">
                      <Clock className="h-4 w-4 text-primary" />
                      <span>{farmer.years_of_experience} yr{farmer.years_of_experience !== 1 ? "s" : ""} exp</span>
                    </div>
                  )}
                  {farmer.total_orders > 0 && (
                    <div className="flex items-center gap-2 text-sm">
                      <ShoppingBag className="h-4 w-4 text-primary" />
                      <span>{farmer.total_orders} orders</span>
                    </div>
                  )}
                  {farmer.is_organic && (
                    <div className="flex items-center gap-2 text-sm text-green-600">
                      <Leaf className="h-4 w-4" />
                      <span>Organic</span>
                    </div>
                  )}
                </div>

                {/* Certifications */}
                {farmer.certifications && farmer.certifications.length > 0 && (
                  <div>
                    <h3 className="text-xs font-medium text-muted-foreground uppercase mb-2">
                      Certifications
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {farmer.certifications.map((cert) => (
                        <Badge key={cert} variant="outline" className="gap-1">
                          <Award className="h-3 w-3" />
                          {cert}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Specializations */}
                {farmer.specializations && farmer.specializations.length > 0 && (
                  <div>
                    <h3 className="text-xs font-medium text-muted-foreground uppercase mb-2">
                      Specializations
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {farmer.specializations.map((spec) => (
                        <Badge key={spec} variant="secondary">
                          {spec}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Products Section */}
          <div className="md:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-foreground">
                Products ({products.length})
              </h2>
            </div>

            {products.length === 0 ? (
              <EmptyState
                icon={Package}
                variant="default"
                title="No products yet"
                description="This farmer hasn't listed any products yet. Check back soon!"
              />
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {products.map((product) => (
                  <Link
                    key={product.id}
                    to={`/products/${product.id}`}
                  >
                    <Card variant="product" className="h-full group">
                      <div className="relative aspect-square overflow-hidden bg-muted">
                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            alt={product.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Package className="h-10 w-10 text-muted-foreground/30" />
                          </div>
                        )}
                        {product.is_organic && (
                          <Badge className="absolute top-2 left-2 bg-green-600/90 text-white border-0 text-xs">
                            <Leaf className="h-3 w-3 mr-1" />
                            Organic
                          </Badge>
                        )}
                        {product.compare_at_price && product.compare_at_price > product.price && (
                          <Badge className="absolute top-2 right-2 bg-red-500 text-white border-0 text-xs">
                            {Math.round(((product.compare_at_price - product.price) / product.compare_at_price) * 100)}% OFF
                          </Badge>
                        )}
                      </div>

                      <div className="p-3">
                        <h3 className="font-medium text-sm text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                          {product.name}
                        </h3>

                        <div className="flex items-center gap-1 mt-1">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          <span className="text-xs text-muted-foreground">
                            {product.avg_rating?.toFixed(1) || "0.0"} ({product.total_reviews})
                          </span>
                        </div>

                        <div className="flex items-baseline gap-2 mt-2">
                          <span className="font-bold text-base text-foreground">
                            ₹{product.price}
                          </span>
                          {product.compare_at_price && product.compare_at_price > product.price && (
                            <span className="text-xs text-muted-foreground line-through">
                              ₹{product.compare_at_price}
                            </span>
                          )}
                          <span className="text-xs text-muted-foreground">
                            /{product.unit}
                          </span>
                        </div>

                        {!product.is_in_stock && (
                          <Badge variant="destructive" className="mt-2 text-xs">
                            Out of Stock
                          </Badge>
                        )}
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
