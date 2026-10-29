"use client";

import { useEffect, useRef } from "react";
import { useAuth, useClerk } from "@clerk/nextjs";
import { toast } from "sonner";
import { AUTH_EXPIRED_EVENT, setApiAuthState } from "@/lib/api/client";
import { useCartStore } from "@/store/cart-store";
import { useFavoritesStore } from "@/store/favorites-store";

/** Wires Clerk session tokens into the shared API client. */
export function ApiAuthProvider({ children }: { children: React.ReactNode }) {
  const { getToken, isSignedIn, isLoaded, userId } = useAuth();
  const { signOut } = useClerk();
  const handling = useRef(false);

  // Set synchronously during render so child queries that fire on mount
  // already carry the token (no first-request 401 race).
  setApiAuthState({
    isLoaded: Boolean(isLoaded),
    isSignedIn: Boolean(isSignedIn),
    getToken: isSignedIn ? (opts) => getToken(opts) : null,
  });

  // Cart and wishlist belong to one account on a shared device (F17): a guest
  // list is adopted on sign-in; another user's list is cleared.
  useEffect(() => {
    if (!isLoaded) return;
    const owner = isSignedIn && userId ? userId : null;
    const sync = () => {
      useCartStore.getState().syncOwner(owner);
      useFavoritesStore.getState().syncOwner(owner);
    };
    if (useCartStore.persist.hasHydrated() && useFavoritesStore.persist.hasHydrated()) {
      sync();
      return;
    }
    const unsubs = [
      useCartStore.persist.onFinishHydration(sync),
      useFavoritesStore.persist.onFinishHydration(sync),
    ];
    return () => unsubs.forEach((u) => u());
  }, [isLoaded, isSignedIn, userId]);

  useEffect(() => {
    const onExpired = () => {
      if (handling.current) return;
      handling.current = true;
      toast.error("Your session expired. Please sign in again.");
      const here = `${window.location.pathname}${window.location.search}`;
      void signOut({
        redirectUrl: `/login?redirect_url=${encodeURIComponent(here)}`,
      }).finally(() => {
        handling.current = false;
      });
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, [signOut]);

  return <>{children}</>;
}
