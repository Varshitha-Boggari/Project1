import { createContext, useContext, useState, ReactNode, useEffect } from "react";

interface RecentItem {
  id: string;
  name: string;
  price: number;
  image: string;
  unit: string;
  viewedAt: number;
}

interface RecentlyViewedContextType {
  items: RecentItem[];
  addToRecentlyViewed: (item: Omit<RecentItem, "viewedAt">) => void;
  removeFromRecentlyViewed: (id: string) => void;
  clearRecentlyViewed: () => void;
}

const RecentlyViewedContext = createContext<RecentlyViewedContextType | undefined>(undefined);

const MAX_RECENT_ITEMS = 10;

export function RecentlyViewedProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<RecentItem[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("recently-viewed");
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });

  useEffect(() => {
    localStorage.setItem("recently-viewed", JSON.stringify(items));
  }, [items]);

  const addToRecentlyViewed = (item: Omit<RecentItem, "viewedAt">) => {
    setItems((prev) => {
      const filtered = prev.filter((i) => i.id !== item.id);
      const newItem = { ...item, viewedAt: Date.now() };
      return [newItem, ...filtered].slice(0, MAX_RECENT_ITEMS);
    });
  };

  const removeFromRecentlyViewed = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const clearRecentlyViewed = () => {
    setItems([]);
  };

  return (
    <RecentlyViewedContext.Provider
      value={{ items, addToRecentlyViewed, removeFromRecentlyViewed, clearRecentlyViewed }}
    >
      {children}
    </RecentlyViewedContext.Provider>
  );
}

export function useRecentlyViewed() {
  const context = useContext(RecentlyViewedContext);
  if (!context) {
    throw new Error("useRecentlyViewed must be used within a RecentlyViewedProvider");
  }
  return context;
}
