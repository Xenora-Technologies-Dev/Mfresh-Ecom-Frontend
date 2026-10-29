import { create } from "zustand";
import { persist } from "zustand/middleware";

interface FavoritesState {
  favorites: string[];
  /** Clerk user id the persisted list belongs to (null = guest). */
  ownerId: string | null;
  toggleFavorite: (productId: string) => void;
  isFavorite: (productId: string) => boolean;
  clearFavorites: () => void;
  /** Drop ids that no longer resolve to a product (F30). */
  prune: (validIds: string[]) => void;
  syncOwner: (userId: string | null) => void;
}

export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set, get) => ({
      favorites: [],
      ownerId: null,
      toggleFavorite: (productId) =>
        set((state) => ({
          favorites: state.favorites.includes(productId)
            ? state.favorites.filter((id) => id !== productId)
            : [...state.favorites, productId],
        })),
      isFavorite: (productId) => get().favorites.includes(productId),
      clearFavorites: () => set({ favorites: [] }),
      prune: (validIds) => {
        const valid = new Set(validIds);
        const next = get().favorites.filter((id) => valid.has(id));
        if (next.length !== get().favorites.length) set({ favorites: next });
      },
      syncOwner: (userId) => {
        const { ownerId } = get();
        if (ownerId === userId) return;
        if (userId && ownerId === null) {
          set({ ownerId: userId });
          return;
        }
        set({ ownerId: userId, favorites: [] });
      },
    }),
    {
      name: "mfresh-favorites",
      version: 2,
      partialize: (state) => ({ favorites: state.favorites, ownerId: state.ownerId }),
      migrate: (persisted) => {
        const p = (persisted ?? {}) as Partial<FavoritesState>;
        return {
          favorites: Array.isArray(p.favorites) ? p.favorites : [],
          ownerId: null,
        } as unknown as FavoritesState;
      },
    },
  ),
);
