"use client";

import React, { createContext, useContext, useCallback, useSyncExternalStore } from "react";
import type { CartItemInput } from "@/lib/types";

const STORAGE_KEY = "modgrid_cart_v1";
const EMPTY_ITEMS: CartItemInput[] = [];

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedParsed: CartItemInput[] = EMPTY_ITEMS;

function readStorageSnapshot(): CartItemInput[] {
  if (typeof window === "undefined") return EMPTY_ITEMS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_ITEMS;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      cachedParsed = parsed.filter(
        (i): i is CartItemInput =>
          typeof i === "object" &&
          i !== null &&
          typeof (i as CartItemInput).variant_id === "string" &&
          typeof (i as CartItemInput).qty === "number" &&
          (i as CartItemInput).qty > 0,
      );
    } else {
      cachedParsed = EMPTY_ITEMS;
    }
    return cachedParsed;
  } catch {
    return EMPTY_ITEMS;
  }
}

function writeStorage(next: CartItemInput[]) {
  try {
    const raw = JSON.stringify(next);
    window.localStorage.setItem(STORAGE_KEY, raw);
    cachedRaw = raw;
    cachedParsed = next;
  } catch {
    // Ignore quota errors
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getServerSnapshot(): CartItemInput[] {
  return EMPTY_ITEMS;
}

const subscribeNoop = () => () => {};

interface CartContextValue {
  items: CartItemInput[];
  totalCount: number;
  addItem: (variantId: string, qty?: number) => void;
  setItemQty: (variantId: string, qty: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
  hydrated: boolean;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(subscribe, readStorageSnapshot, getServerSnapshot);
  const hydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );

  const addItem = useCallback((variantId: string, qty = 1) => {
    const prev = readStorageSnapshot();
    const existing = prev.find((i) => i.variant_id === variantId);
    const next = existing
      ? prev.map((i) =>
          i.variant_id === variantId ? { ...i, qty: Math.min(10, i.qty + qty) } : i,
        )
      : [...prev, { variant_id: variantId, qty: Math.min(10, Math.max(1, qty)) }];
    writeStorage(next);
  }, []);

  const setItemQty = useCallback((variantId: string, qty: number) => {
    const prev = readStorageSnapshot();
    const next =
      qty <= 0
        ? prev.filter((i) => i.variant_id !== variantId)
        : prev.map((i) =>
            i.variant_id === variantId ? { ...i, qty: Math.min(10, qty) } : i,
          );
    writeStorage(next);
  }, []);

  const removeItem = useCallback((variantId: string) => {
    const prev = readStorageSnapshot();
    writeStorage(prev.filter((i) => i.variant_id !== variantId));
  }, []);

  const clearCart = useCallback(() => {
    writeStorage(EMPTY_ITEMS);
  }, []);

  const totalCount = items.reduce((sum, i) => sum + i.qty, 0);

  return (
    <CartContext.Provider
      value={{ items, totalCount, addItem, setItemQty, removeItem, clearCart, hydrated }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
