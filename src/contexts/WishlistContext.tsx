import { createContext, useContext, useState, ReactNode, useEffect, useCallback, useRef } from "react";
import { useAuth } from "./AuthContext";
import {
  getWishlist as fetchWishlistAPI,
  addToWishlistAPI,
  removeFromWishlistAPI,
} from "@/services/wishlist";

interface WishlistItem {
  id: string;
  name: string;
  price: number;
  image: string;
  unit: string;
  farmerId: string;
  farmerName: string;
}

interface WishlistContextType {
  items: WishlistItem[];
  addToWishlist: (item: WishlistItem) => void;
  removeFromWishlist: (id: string) => void;
  isInWishlist: (id: string) => boolean;
  toggleWishlist: (item: WishlistItem) => void;
  isLoading: boolean;
}

const STORAGE_KEY = "wishlist";

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

/** Read from localStorage */
const readLocal = (): WishlistItem[] => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
};

/** Write to localStorage */
const writeLocal = (items: WishlistItem[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
};

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const prevUserIdRef = useRef<string | null>(null);

  // ------- Load wishlist whenever auth state changes -------
  useEffect(() => {
    const userId = user?.id ?? null;
    // Avoid re-running for the same user
    if (userId === prevUserIdRef.current) return;
    prevUserIdRef.current = userId;

    if (!userId) {
      // Logged out: use localStorage
      setItems(readLocal());
      return;
    }

    // Logged in: fetch from API then merge any localStorage items
    let cancelled = false;
    (async () => {
      setIsLoading(true);
      try {
        const serverItems = await fetchWishlistAPI();

        if (cancelled) return;

        // Merge localStorage items that aren't already on server
        const localItems = readLocal();
        const serverIds = new Set(serverItems.map((i) => i.id));
        const toSync = localItems.filter((i) => !serverIds.has(i.id));

        // Fire-and-forget adds for local-only items
        for (const item of toSync) {
          addToWishlistAPI(item.id).catch(() => {});
        }

        // Combine (server items take precedence)
        const merged = [...serverItems, ...toSync];
        setItems(merged);

        // Clear localStorage now that data lives in DB
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // API failed – fall back to localStorage
        if (!cancelled) setItems(readLocal());
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [user?.id]);

  // ------- Persist to localStorage when logged out -------
  useEffect(() => {
    if (!user) {
      writeLocal(items);
    }
  }, [items, user]);

  // ------- Actions -------
  const addToWishlist = useCallback(
    (item: WishlistItem) => {
      setItems((prev) => {
        if (prev.find((i) => i.id === item.id)) return prev;
        return [...prev, item];
      });

      if (user) {
        addToWishlistAPI(item.id).catch((err) =>
          console.error("Failed to sync wishlist add:", err)
        );
      }
    },
    [user]
  );

  const removeFromWishlist = useCallback(
    (id: string) => {
      setItems((prev) => prev.filter((i) => i.id !== id));

      if (user) {
        removeFromWishlistAPI(id).catch((err) =>
          console.error("Failed to sync wishlist remove:", err)
        );
      }
    },
    [user]
  );

  const isInWishlist = useCallback(
    (id: string) => items.some((i) => i.id === id),
    [items]
  );

  const toggleWishlist = useCallback(
    (item: WishlistItem) => {
      if (isInWishlist(item.id)) {
        removeFromWishlist(item.id);
      } else {
        addToWishlist(item);
      }
    },
    [isInWishlist, addToWishlist, removeFromWishlist]
  );

  return (
    <WishlistContext.Provider
      value={{ items, addToWishlist, removeFromWishlist, isInWishlist, toggleWishlist, isLoading }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used within a WishlistProvider");
  }
  return context;
}
