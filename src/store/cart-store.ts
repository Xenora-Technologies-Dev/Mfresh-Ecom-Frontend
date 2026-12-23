"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { EMPTY_ENQUIRY_DETAILS, type EnquiryDetails } from "@/lib/whatsapp";

export type CartItem = {
  productId: string;
  slug: string;
  name: string;
  quantity: number;
  moqUnit: string;
  price: number;
  currency: string;
  image?: string;
  /** M Fresh product code, shown in the WhatsApp message */
  code?: string;
  /** Product MOQ at the time it was added; the cart never goes below it. */
  minQuantity?: number;
};

interface CartState {
  items: CartItem[];
  /** One product being enquired about on its own, without joining the list. */
  direct: CartItem | null;
  /** Optional contact details, remembered for the next enquiry. */
  details: EnquiryDetails;
  drawerOpen: boolean;
  /** Clerk user id the persisted cart belongs to (null = guest). */
  ownerId: string | null;
  /**
   * Identifies one version of the enquiry. Reopening WhatsApp with nothing
   * changed keeps the key, so it is logged once; any edit starts a new one.
   */
  pendingKey: string | null;
  addItem: (item: CartItem) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
  setDetails: (details: Partial<EnquiryDetails>) => void;
  openDrawer: () => void;
  openDirect: (item: CartItem) => void;
  closeDrawer: () => void;
  getPendingKey: () => string;
  /** Called whenever the signed-in user changes (F17). */
  syncOwner: (userId: string | null) => void;
}

export function minQuantityOf(item: Pick<CartItem, "minQuantity">): number {
  const min = Number(item.minQuantity);
  return Number.isFinite(min) && min >= 1 ? Math.floor(min) : 1;
}

function newKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // RFC4122 v4 fallback for old browsers.
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      direct: null,
      details: EMPTY_ENQUIRY_DETAILS,
      drawerOpen: false,
      ownerId: null,
      pendingKey: null,
      addItem: (item) => {
        const min = minQuantityOf(item);
        const quantity = Math.max(min, Math.floor(item.quantity) || min);
        const existing = get().items.find((i) => i.productId === item.productId);
        if (existing) {
          set({
            pendingKey: null,
            items: get().items.map((i) =>
              i.productId === item.productId
                ? {
                    ...i,
                    ...item,
                    // Re-adding never shrinks what is already in the cart (F20).
                    quantity: Math.max(i.quantity, quantity),
                    image: item.image ?? i.image,
                  }
                : i,
            ),
          });
          return;
        }
        set({ pendingKey: null, items: [...get().items, { ...item, quantity }] });
      },
      removeItem: (productId) =>
        set({ pendingKey: null, items: get().items.filter((i) => i.productId !== productId) }),
      updateQuantity: (productId, quantity) => {
        const withQuantity = (i: CartItem) => ({
          ...i,
          quantity: Math.max(minQuantityOf(i), Math.floor(quantity) || 0),
        });
        const { direct, items } = get();
        if (direct) {
          set({ pendingKey: null, direct: withQuantity(direct) });
          return;
        }
        set({
          pendingKey: null,
          items: items.map((i) => (i.productId === productId ? withQuantity(i) : i)),
        });
      },
      clear: () => set({ items: [], pendingKey: null }),
      setDetails: (details) =>
        set({ pendingKey: null, details: { ...get().details, ...details } }),
      openDrawer: () =>
        set(
          get().direct
            ? { drawerOpen: true, direct: null, pendingKey: null }
            : { drawerOpen: true },
        ),
      openDirect: (item) =>
        set({ drawerOpen: true, direct: item, pendingKey: null }),
      closeDrawer: () => set({ drawerOpen: false }),
      getPendingKey: () => {
        const current = get().pendingKey;
        if (current) return current;
        const key = newKey();
        set({ pendingKey: key });
        return key;
      },
      syncOwner: (userId) => {
        const { ownerId } = get();
        if (ownerId === userId) return;
        if (userId && ownerId === null) {
          // Guest cart is adopted by the user who just signed in.
          set({ ownerId: userId });
          return;
        }
        // Different user, or signed out: never leak the previous cart.
        set({ ownerId: userId, items: [], pendingKey: null, direct: null, details: EMPTY_ENQUIRY_DETAILS, drawerOpen: false });
      },
    }),
    {
      name: "mfresh-cart",
      version: 2,
      partialize: (state) => ({
        items: state.items,
        details: state.details,
        ownerId: state.ownerId,
        pendingKey: state.pendingKey,
      }),
      migrate: (persisted) => {
        const p = (persisted ?? {}) as Partial<CartState>;
        // Pre-v2 carts have no owner; treat as guest so the next sign-in adopts it.
        return { items: Array.isArray(p.items) ? p.items : [], ownerId: null, pendingKey: null } as unknown as CartState;
      },
    },
  ),
);
