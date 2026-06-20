import { createContext, useContext, useState, ReactNode, useEffect, useCallback, useRef } from "react";
import { useAuth } from "./AuthContext";
import {
  getCartAPI,
  addToCartAPI,
  updateCartItemAPI,
  removeFromCartAPI,
  clearCartAPI,
  syncCartAPI,
} from "@/services/cart";

export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
  unit: string;
  farmerId: string;
  farmerName: string;
}

interface CartContextType {
  items: CartItem[];
  addToCart: (item: Omit<CartItem, "quantity">) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
  isLoading: boolean;
}

const STORAGE_KEY = "farm2home_cart";

const CartContext = createContext<CartContextType | undefined>(undefined);

/** Read from localStorage */
const readLocal = (): CartItem[] => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
};

/** Write to localStorage */
const writeLocal = (items: CartItem[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
};

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const prevUserIdRef = useRef<string | null>(null);

  // ------- Load cart whenever auth state changes -------
  useEffect(() => {
    const userId = user?.id ?? null;
    if (userId === prevUserIdRef.current) return;
    prevUserIdRef.current = userId;

    if (!userId) {
      // Logged out: use localStorage
      setItems(readLocal());
      return;
    }

    // Logged in: sync local items then fetch from API
    let cancelled = false;
    (async () => {
      setIsLoading(true);
      try {
        // First, sync any localStorage items to server
        const localItems = readLocal();
        if (localItems.length > 0) {
          await syncCartAPI(
            localItems.map((i) => ({ productId: i.id, quantity: i.quantity }))
          ).catch(() => {});
          localStorage.removeItem(STORAGE_KEY);
        }

        // Then fetch the merged cart from server
        const serverItems = await getCartAPI();
        if (!cancelled) setItems(serverItems);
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
  const addToCart = useCallback(
    (item: Omit<CartItem, "quantity">) => {
      setItems((prev) => {
        const existing = prev.find((i) => i.id === item.id);
        if (existing) {
          return prev.map((i) =>
            i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
          );
        }
        return [...prev, { ...item, quantity: 1 }];
      });

      if (user) {
        addToCartAPI(item.id, 1).catch((err) =>
          console.error("Failed to sync cart add:", err)
        );
      }
    },
    [user]
  );

  const removeFromCart = useCallback(
    (id: string) => {
      setItems((prev) => prev.filter((i) => i.id !== id));

      if (user) {
        removeFromCartAPI(id).catch((err) =>
          console.error("Failed to sync cart remove:", err)
        );
      }
    },
    [user]
  );

  const updateQuantity = useCallback(
    (id: string, quantity: number) => {
      if (quantity <= 0) {
        removeFromCart(id);
        return;
      }
      setItems((prev) =>
        prev.map((i) => (i.id === id ? { ...i, quantity } : i))
      );

      if (user) {
        updateCartItemAPI(id, quantity).catch((err) =>
          console.error("Failed to sync cart update:", err)
        );
      }
    },
    [user, removeFromCart]
  );

  const clearCart = useCallback(() => {
    setItems([]);

    if (user) {
      clearCartAPI().catch((err) =>
        console.error("Failed to sync cart clear:", err)
      );
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [user]);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        totalPrice,
        isLoading,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
