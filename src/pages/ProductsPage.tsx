import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Layout } from "@/components/layout/Layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PredictiveSearch } from "@/components/ui/predictive-search";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { WishlistButton } from "@/components/ui/wishlist-button";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/ui/motion";
import { Plus, Star, Filter, SlidersHorizontal, ChevronDown, Loader2, PackageOpen, Leaf, Apple, Milk, Wheat, Tags } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useWishlist } from "@/contexts/WishlistContext";
import {
  getProducts, getPrimaryImageUrl,
  PublicProduct, ProductCategory,
} from "@/services/products";

const sortOptions = [
  { id: "popular", label: "Most Popular" },
  { id: "price-low", label: "Price: Low to High" },
  { id: "price-high", label: "Price: High to Low" },
  { id: "rating", label: "Top Rated" },
  { id: "newest", label: "Newest First" },
];

const categoryIconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Leaf: Leaf,
  Apple: Apple,
  Milk: Milk,
  Wheat: Wheat,
};

const renderCategoryIcon = (iconName?: string | null) => {
  if (!iconName) return null;
  const LucideIcon = categoryIconMap[iconName];
  if (LucideIcon) {
    return <LucideIcon className="mr-1.5 h-4 w-4 shrink-0" />;
  }
  return <span className="mr-1.5">{iconName}</span>;
};

export default function ProductsPage() {
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();

  // Data state
  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);

  // Filter state
  const [selectedCategory, setSelectedCategory] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [showSort, setShowSort] = useState(false);
  const [sortBy, setSortBy] = useState("popular");
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 500]);
  const [organicOnly, setOrganicOnly] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);

  const fetchProducts = useCallback(async (page = 1) => {
    setIsLoading(true);
    try {
      const res = await getProducts({
        search: searchQuery || undefined,
        category: selectedCategory || undefined,
        organic: organicOnly || undefined,
        sort: sortBy,
        page,
        limit: 20,
        min_price: priceRange[0] > 0 ? priceRange[0] : undefined,
        max_price: priceRange[1] < 500 ? priceRange[1] : undefined,
      });
      setProducts(res.products);
      setCategories(res.categories);
      setTotalPages(res.pagination.totalPages);
      setCurrentPage(res.pagination.page);
    } catch {
      // silent
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, selectedCategory, organicOnly, sortBy, priceRange]);

  // Fetch on mount and when filters change
  useEffect(() => {
    const timer = setTimeout(() => fetchProducts(1), searchQuery ? 300 : 0);
    return () => clearTimeout(timer);
  }, [fetchProducts]);

  const clearFilters = () => {
    setOrganicOnly(false);
    setInStockOnly(false);
    setPriceRange([0, 500]);
    setSelectedCategory("");
  };

  const getImageUrl = (product: PublicProduct): string | null => {
    return getPrimaryImageUrl(product);
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-6">
        {/* Header */}
        <ScrollReveal>
          <div className="mb-6">
            <h1 className="text-2xl md:text-3xl font-bold text-foreground">
              Fresh Products
            </h1>
            <p className="text-muted-foreground mt-1">
              Browse our selection of farm-fresh produce
            </p>
          </div>
        </ScrollReveal>

        {/* Search Bar */}
        <div className="sticky top-0 md:static z-40 bg-background/95 backdrop-blur-sm -mx-4 px-4 py-3 md:py-0 md:bg-transparent md:backdrop-blur-none md:mx-0">
          <PredictiveSearch
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search products..."
            className="flex-1"
          />
        </div>

        {/* Filter & Sort Buttons */}
        <div className="flex flex-col md:flex-row gap-4 mt-3 mb-3 md:mb-6">
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="md:w-auto gap-2"
              onClick={() => setShowFilters(true)}
            >
              <Filter className="h-4 w-4" />
              <span className="hidden md:inline">Filters</span>
            </Button>
            <Button
              variant="outline"
              className="md:w-auto gap-2"
              onClick={() => setShowSort(true)}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span className="hidden md:inline">Sort</span>
              <ChevronDown className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Category Tabs — from DB */}
        <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-2 md:pb-0">
          <motion.div whileTap={{ scale: 0.95 }}>
            <Button
              variant={!selectedCategory ? "default" : "secondary"}
              size="sm"
              onClick={() => setSelectedCategory("")}
              className="flex-shrink-0"
            >
              All
            </Button>
          </motion.div>
          {categories.map((cat) => (
            <motion.div key={cat.id} whileTap={{ scale: 0.95 }}>
              <Button
                variant={selectedCategory === cat.slug ? "default" : "secondary"}
                size="sm"
                onClick={() => setSelectedCategory(cat.slug)}
                className="flex-shrink-0 flex items-center"
              >
                {renderCategoryIcon(cat.icon)}
                {cat.name}
              </Button>
            </motion.div>
          ))}
        </div>

        {/* Loading */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin mb-3" />
            <p className="text-sm">Loading products...</p>
          </div>
        ) : products.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12"
          >
            <PackageOpen className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
            <p className="text-muted-foreground">
              No products found matching your criteria.
            </p>
            <Button variant="outline" className="mt-4" onClick={clearFilters}>
              Clear Filters
            </Button>
          </motion.div>
        ) : (
          <>
            {/* Products Grid */}
            <StaggerContainer className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6 mt-4">
              <AnimatePresence mode="popLayout">
                {products.map((product) => {
                  const imageUrl = getImageUrl(product);
                  const farmer = product.farmers;
                  return (
                    <StaggerItem key={product.id}>
                      <motion.div
                        layout
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        whileHover={{ y: -4 }}
                        transition={{ duration: 0.2 }}
                      >
                        <Card variant="product" className="group relative">
                          <Link to={`/products/${product.id}`}>
                            <div className="relative aspect-square overflow-hidden">
                              {imageUrl ? (
                                <img
                                  src={imageUrl}
                                  alt={product.name}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                              ) : (
                                <div className="w-full h-full bg-muted flex items-center justify-center">
                                  <PackageOpen className="h-10 w-10 text-muted-foreground/40" />
                                </div>
                              )}
                              {product.is_organic && (
                                <Badge variant="organic" className="absolute top-3 left-3">
                                  Organic
                                </Badge>
                              )}
                              <WishlistButton
                                isActive={isInWishlist(product.id)}
                                onClick={() =>
                                  toggleWishlist({
                                    id: product.id,
                                    name: product.name,
                                    price: product.price,
                                    image: imageUrl || '',
                                    unit: product.unit,
                                    farmerId: farmer?.id || product.farmer_id,
                                    farmerName: farmer?.farm_name || '',
                                  })
                                }
                                size="sm"
                                className="absolute top-3 right-3 transition-opacity"
                              />
                            </div>
                          </Link>
                          <div className="p-3 md:p-4">
                            <Link to={`/products/${product.id}`}>
                              <h3 className="font-medium text-sm md:text-base text-foreground group-hover:text-primary transition-colors line-clamp-1">
                                {product.name}
                              </h3>
                            </Link>
                            {farmer && (
                              <p className="text-xs text-muted-foreground mt-1 hidden md:block">
                                {farmer.farm_name}
                              </p>
                            )}
                            <div className="flex items-center gap-1 mt-1 md:mt-2">
                              <Star className="h-3 w-3 md:h-4 md:w-4 fill-amber-400 text-amber-400" />
                              <span className="text-xs md:text-sm text-muted-foreground">
                                {product.avg_rating?.toFixed(1) || '0.0'}
                              </span>
                            </div>
                            <div className="flex items-center justify-between mt-2 md:mt-3">
                              <div>
                                <span className="text-base md:text-lg font-bold text-primary">
                                  ₹{product.price}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  /{product.unit}
                                </span>
                              </div>
                              <motion.div whileTap={{ scale: 0.9 }}>
                                <Button
                                  variant="cart"
                                  size="icon-sm"
                                  onClick={() =>
                                    addToCart({
                                      id: product.id,
                                      name: product.name,
                                      price: product.price,
                                      image: imageUrl || '',
                                      unit: product.unit,
                                      farmerId: farmer?.id || product.farmer_id,
                                      farmerName: farmer?.farm_name || '',
                                    })
                                  }
                                >
                                  <Plus className="h-4 w-4" />
                                </Button>
                              </motion.div>
                            </div>
                          </div>
                        </Card>
                      </motion.div>
                    </StaggerItem>
                  );
                })}
              </AnimatePresence>
            </StaggerContainer>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-8">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage <= 1}
                  onClick={() => fetchProducts(currentPage - 1)}
                >
                  Previous
                </Button>
                <span className="flex items-center text-sm text-muted-foreground px-3">
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage >= totalPages}
                  onClick={() => fetchProducts(currentPage + 1)}
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )}

        {/* Filter Bottom Sheet */}
        <BottomSheet
          open={showFilters}
          onClose={() => setShowFilters(false)}
          title="Filters"
        >
          <div className="p-4 md:p-6 space-y-6 pb-24 md:pb-6">
            <div>
              <h4 className="font-medium text-foreground mb-3">Product Type</h4>
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant={organicOnly ? "default" : "outline"}
                  size="sm"
                  onClick={() => setOrganicOnly(!organicOnly)}
                  className="justify-center h-10"
                >
                  Organic
                </Button>
                <Button
                  variant={inStockOnly ? "default" : "outline"}
                  size="sm"
                  onClick={() => setInStockOnly(!inStockOnly)}
                  className="justify-center h-10"
                >
                  In Stock
                </Button>
              </div>
            </div>
            <div>
              <h4 className="font-medium text-foreground mb-3">Category</h4>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={!selectedCategory ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory("")}
                  className="h-9 px-3 flex items-center"
                >
                  All
                </Button>
                {categories.map((cat) => (
                  <Button
                    key={cat.id}
                    variant={selectedCategory === cat.slug ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedCategory(cat.slug)}
                    className="h-9 px-3 gap-1 flex items-center"
                  >
                    {renderCategoryIcon(cat.icon)}
                    {cat.name}
                  </Button>
                ))}
              </div>
            </div>
            <div>
              <h4 className="font-medium text-foreground mb-3">Price Range</h4>
              <div className="space-y-3">
                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="text-xs text-muted-foreground mb-1 block">Min Price</label>
                    <input
                      type="number"
                      min="0"
                      max={priceRange[1]}
                      value={priceRange[0]}
                      onChange={(e) => setPriceRange([Math.min(Number(e.target.value), priceRange[1]), priceRange[1]])}
                      className="w-full h-10 px-3 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="text-xs text-muted-foreground mb-1 block">Max Price</label>
                    <input
                      type="number"
                      min={priceRange[0]}
                      max="500"
                      value={priceRange[1]}
                      onChange={(e) => setPriceRange([priceRange[0], Math.max(Number(e.target.value), priceRange[0])])}
                      className="w-full h-10 px-3 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>
                <input
                  type="range"
                  min="0"
                  max="500"
                  value={priceRange[1]}
                  onChange={(e) => setPriceRange([priceRange[0], Number(e.target.value)])}
                  className="w-full accent-primary h-2 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>₹{priceRange[0]}</span>
                  <span>₹{priceRange[1]}</span>
                </div>
              </div>
            </div>
            <div className="flex gap-3 pt-4 border-t border-border">
              <Button variant="outline" className="flex-1" onClick={clearFilters}>
                Clear All
              </Button>
              <Button
                variant="hero"
                className="flex-1"
                onClick={() => setShowFilters(false)}
              >
                Apply Filters
              </Button>
            </div>
          </div>
        </BottomSheet>

        {/* Sort Bottom Sheet */}
        <BottomSheet
          open={showSort}
          onClose={() => setShowSort(false)}
          title="Sort By"
        >
          <div className="p-4 space-y-2">
            {sortOptions.map((option) => (
              <button
                key={option.id}
                onClick={() => {
                  setSortBy(option.id);
                  setShowSort(false);
                }}
                className={`w-full text-left px-4 py-3 rounded-xl transition-colors ${
                  sortBy === option.id
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-secondary"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </BottomSheet>
      </div>
    </Layout>
  );
}
