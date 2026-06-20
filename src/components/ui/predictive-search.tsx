import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Clock, TrendingUp, X } from "lucide-react";
import { Input } from "./input";
import { cn } from "@/lib/utils";

interface PredictiveSearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

const trendingSearches = [
  "Fresh Tomatoes",
  "Organic Vegetables",
  "Farm Eggs",
  "Local Honey",
  "Fresh Milk",
];

const MAX_RECENT_SEARCHES = 5;

export function PredictiveSearch({
  value,
  onChange,
  placeholder = "Search products...",
  className,
}: PredictiveSearchProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("recent-searches");
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    localStorage.setItem("recent-searches", JSON.stringify(recentSearches));
  }, [recentSearches]);

  const addToRecentSearches = (search: string) => {
    if (!search.trim()) return;
    setRecentSearches((prev) => {
      const filtered = prev.filter((s) => s.toLowerCase() !== search.toLowerCase());
      return [search, ...filtered].slice(0, MAX_RECENT_SEARCHES);
    });
  };

  const removeFromRecentSearches = (search: string) => {
    setRecentSearches((prev) => prev.filter((s) => s !== search));
  };

  const handleSelect = (search: string) => {
    onChange(search);
    addToRecentSearches(search);
    setIsFocused(false);
    inputRef.current?.blur();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (value.trim()) {
      addToRecentSearches(value.trim());
      setIsFocused(false);
      inputRef.current?.blur();
    }
  };

  const showDropdown = isFocused && !value.trim();

  // Highlight matching text in search results
  const highlightMatch = (text: string, query: string) => {
    if (!query.trim()) return text;
    const regex = new RegExp(`(${query})`, "gi");
    const parts = text.split(regex);
    return parts.map((part, i) =>
      regex.test(part) ? (
        <span key={i} className="bg-accent/30 text-accent-foreground font-medium">
          {part}
        </span>
      ) : (
        part
      )
    );
  };

  // Filter suggestions based on input
  const suggestions = value.trim()
    ? [...recentSearches, ...trendingSearches]
        .filter((s, i, arr) => arr.indexOf(s) === i)
        .filter((s) => s.toLowerCase().includes(value.toLowerCase()))
        .slice(0, 5)
    : [];

  return (
    <div className={cn("relative", className)}>
      <form onSubmit={handleSubmit}>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            ref={inputRef}
            type="text"
            placeholder={placeholder}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setTimeout(() => setIsFocused(false), 200)}
            className="pl-12 pr-10"
          />
          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="absolute right-4 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-secondary transition-colors"
            >
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          )}
        </div>
      </form>

      <AnimatePresence>
        {(showDropdown || suggestions.length > 0) && isFocused && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-full left-0 right-0 mt-2 bg-card rounded-2xl shadow-elevated border border-border overflow-hidden z-50"
          >
            {/* Recent Searches */}
            {showDropdown && recentSearches.length > 0 && (
              <div className="p-3 border-b border-border">
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  Recent Searches
                </h4>
                <div className="space-y-1">
                  {recentSearches.map((search) => (
                    <div
                      key={search}
                      className="flex items-center justify-between group"
                    >
                      <button
                        onClick={() => handleSelect(search)}
                        className="flex-1 text-left py-2 px-3 text-sm text-foreground hover:bg-secondary rounded-lg transition-colors"
                      >
                        {search}
                      </button>
                      <button
                        onClick={() => removeFromRecentSearches(search)}
                        className="p-1.5 opacity-0 group-hover:opacity-100 hover:bg-secondary rounded-lg transition-all"
                      >
                        <X className="h-3.5 w-3.5 text-muted-foreground" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Trending Searches */}
            {showDropdown && (
              <div className="p-3">
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <TrendingUp className="h-3.5 w-3.5" />
                  Trending
                </h4>
                <div className="flex flex-wrap gap-2">
                  {trendingSearches.map((search) => (
                    <button
                      key={search}
                      onClick={() => handleSelect(search)}
                      className="px-3 py-1.5 text-sm bg-secondary text-secondary-foreground rounded-full hover:bg-primary hover:text-primary-foreground transition-colors"
                    >
                      {search}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Search Suggestions */}
            {suggestions.length > 0 && (
              <div className="p-2">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => handleSelect(suggestion)}
                    className="w-full text-left py-2.5 px-3 text-sm text-foreground hover:bg-secondary rounded-lg transition-colors flex items-center gap-2"
                  >
                    <Search className="h-4 w-4 text-muted-foreground" />
                    {highlightMatch(suggestion, value)}
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
