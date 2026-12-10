"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { STORE_CONFIG } from "@/config/store";
import type { CartItem, ProductDTO } from "@/types/store";

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  isHydrated: boolean;
  totalItems: number;
  subtotal: number;
  shippingFee: number;
  total: number;
  freeShippingProgress: number;
  amountToFreeShipping: number;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: ProductDTO, selectedModel: string, quantity?: number) => void;
  updateQuantity: (productId: string, selectedModel: string, quantity: number) => void;
  removeItem: (productId: string, selectedModel: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "i_accessories_cart_v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartItem[];
        if (Array.isArray(parsed)) {
          setItems(parsed);
        }
      }
    } catch {
      // Ignore invalid localStorage payload
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items, isHydrated]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback(
    (product: ProductDTO, selectedModel: string, quantity = 1) => {
      setItems((prev) => {
        const idx = prev.findIndex(
          (i) => i.productId === product.id && i.selectedModel === selectedModel
        );
        if (idx >= 0) {
          const updated = [...prev];
          const nextQty = Math.min(
            product.stock,
            updated[idx].quantity + quantity
          );
          updated[idx] = {
            ...updated[idx],
            stock: product.stock,
            quantity: nextQty,
          };
          return updated;
        }
        return [
          ...prev,
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            price: product.price,
            image: product.images[0] ?? "",
            category: product.category,
            selectedModel,
            quantity: Math.min(product.stock, Math.max(1, quantity)),
            stock: product.stock,
          },
        ];
      });
      setIsOpen(true);
    },
    []
  );

  const updateQuantity = useCallback(
    (productId: string, selectedModel: string, quantity: number) => {
      setItems((prev) => {
        if (quantity <= 0) {
          return prev.filter(
            (i) => !(i.productId === productId && i.selectedModel === selectedModel)
          );
        }
        return prev.map((i) =>
          i.productId === productId && i.selectedModel === selectedModel
            ? { ...i, quantity: Math.min(i.stock, Math.max(1, quantity)) }
            : i
        );
      });
    },
    []
  );

  const removeItem = useCallback((productId: string, selectedModel: string) => {
    setItems((prev) =>
      prev.filter(
        (i) => !(i.productId === productId && i.selectedModel === selectedModel)
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const metrics = useMemo(() => {
    const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = Number(
      items
        .reduce((sum, item) => sum + item.price * item.quantity, 0)
        .toFixed(2)
    );
    const threshold = STORE_CONFIG.shipping.freeShippingThreshold;
    const shippingFee =
      items.length === 0 || subtotal >= threshold
        ? 0
        : STORE_CONFIG.shipping.standardFee;
    const total = Number((subtotal + shippingFee).toFixed(2));
    const amountToFreeShipping = Math.max(
      0,
      Number((threshold - subtotal).toFixed(2))
    );
    const freeShippingProgress = Math.min(100, (subtotal / threshold) * 100);

    return {
      totalItems,
      subtotal,
      shippingFee,
      total,
      amountToFreeShipping,
      freeShippingProgress,
    };
  }, [items]);

  const value = useMemo(
    () => ({
      items,
      isOpen,
      isHydrated,
      ...metrics,
      openCart,
      closeCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [
      items,
      isOpen,
      isHydrated,
      metrics,
      openCart,
      closeCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
