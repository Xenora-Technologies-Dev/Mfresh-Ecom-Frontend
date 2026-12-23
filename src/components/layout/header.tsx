"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  ClipboardList,
  Heart,
  LogIn,
  Menu,
  Store,
  User,
  UserPlus,
  X,
} from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useUser, UserButton } from "@clerk/nextjs";
import { CategoriesNavDropdown } from "@/components/layout/categories-nav-dropdown";
import { NavMenu } from "@/components/layout/nav-menu";
import { HeaderSearchBar, Logo } from "@/components/layout/search-bar";
import { LocationSelector } from "@/components/layout/location-selector";
import { CurrencySwitcher } from "@/components/shared/currency-switcher";
import { LoginModal, useLoginModalStore } from "@/components/auth/login-modal";
import { EnquiryDrawer } from "@/components/enquiry/enquiry-drawer";
import { MORE_LINKS, NAV_LINKS } from "@/lib/constants";
import { getDashboardPath, getOpsPortalUrl, resolvePortalState } from "@/lib/auth/roles";
import { useFavoritesStore } from "@/store/favorites-store";
import { useCartStore } from "@/store/cart-store";
import { cn } from "@/lib/utils";

function HeaderLocationSelector() {
  return (
    <Suspense fallback={null}>
      <LocationSelector />
    </Suspense>
  );
}

function isNavActive(pathname: string, href: string) {
  // "New Arrivals" is a filter of Products, so only Products is highlighted
  if (href.includes("?")) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function CountBadge({ count, className }: { count: number; className: string }) {
  if (!count) return null;
  return (
    <span
      className={cn(
        "absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-xs font-bold text-white ring-2 ring-white",
        className,
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

const ACCOUNT_LINK =
  "flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-dark-gray hover:bg-light-gray";

function GuestAccountLinks({ onLogin }: { onLogin: () => void }) {
  return (
    <>
      <button type="button" onClick={onLogin} className={ACCOUNT_LINK}>
        <LogIn className="h-4 w-4 text-secondary" />
        Log in
      </button>
      <Link href="/sign-up?role=buyer" className={ACCOUNT_LINK}>
        <UserPlus className="h-4 w-4 text-primary" />
        Register as a buyer
      </Link>
      <Link href="/sign-up?role=seller" className={ACCOUNT_LINK}>
        <Store className="h-4 w-4 text-primary" />
        Register as a seller
      </Link>
    </>
  );
}

export function Header() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const favoritesCount = useFavoritesStore((s) => s.favorites.length);

  const { isLoaded, isSignedIn, user } = useUser();
  const openLoginModal = useLoginModalStore((s) => s.openModal);
  const cartCount = useCartStore((s) => s.items.length);
  const openCartDrawer = useCartStore((s) => s.openDrawer);

  const portal = resolvePortalState(
    isLoaded,
    isSignedIn,
    (user?.publicMetadata ?? null) as Record<string, unknown> | null,
  );
  const signedIn = Boolean(isLoaded && isSignedIn);
  // Only show sign-in / register CTAs once Clerk confirms a guest (F10).
  const isGuest = portal.kind === "guest";
  const dashboardPath =
    portal.kind === "ready"
      ? getDashboardPath(portal.role)
      : portal.kind === "admin"
        ? getOpsPortalUrl()
        : "/onboarding";
  const dashboardLabel =
    portal.kind === "admin"
      ? "Operations"
      : portal.kind === "needs-onboarding"
        ? "Finish setup"
        : "Dashboard";

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const enquiryLabel = `Enquiry list, ${cartCount} product${cartCount === 1 ? "" : "s"}`;

  return (
    <header className="sticky top-0 z-[100] w-full border-b border-border bg-white shadow-sm">
      <div className="container-main">
        <div className="flex h-[60px] items-center gap-2 md:h-[80px] md:gap-4">
          <Logo className="mr-auto md:mr-1" />

          <HeaderSearchBar className="hidden min-w-0 flex-1 md:block" />

          <Link
            href="/wishlist"
            aria-label={`Wishlist, ${favoritesCount} product${favoritesCount === 1 ? "" : "s"}`}
            className="relative hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary-muted text-secondary transition-colors hover:bg-secondary/15 md:flex"
          >
            <Heart className="h-5 w-5" />
            <CountBadge count={favoritesCount} className="bg-secondary" />
          </Link>

          <button
            type="button"
            onClick={openCartDrawer}
            aria-label={enquiryLabel}
            className="relative flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-full bg-primary-muted text-sm font-semibold text-primary transition-colors hover:bg-primary/15 lg:px-4"
          >
            <ClipboardList className="h-5 w-5" />
            <span className="hidden lg:inline">Enquiry list</span>
            <CountBadge count={cartCount} className="bg-primary" />
          </button>

          <div className="hidden shrink-0 items-center gap-3 md:flex">
            {signedIn ? (
              <>
                <Link
                  href={dashboardPath}
                  className="inline-flex h-11 items-center whitespace-nowrap rounded-full bg-secondary px-5 text-sm font-semibold text-white transition-colors hover:bg-secondary-dark"
                >
                  {dashboardLabel}
                </Link>
                <UserButton />
              </>
            ) : isGuest ? (
              <NavMenu
                align="right"
                panelClassName="w-60 p-1.5"
                triggerClassName="h-11 rounded-full bg-secondary px-4 text-white hover:bg-secondary-dark"
                trigger={() => (
                  <>
                    <User className="h-5 w-5" />
                    Account
                  </>
                )}
              >
                <GuestAccountLinks onLogin={openLoginModal} />
              </NavMenu>
            ) : null}
          </div>

          <button
            type="button"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border md:hidden"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <div className="pb-2.5 md:hidden">
          <HeaderSearchBar />
        </div>
      </div>

      <div className="hidden border-t border-border bg-white md:block">
        <div className="container-main flex h-12 items-center gap-3 lg:gap-5">
          <CategoriesNavDropdown />
          <nav aria-label="Main" className="flex min-w-0 items-center gap-3 lg:gap-5">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "whitespace-nowrap py-2 text-sm font-medium transition-colors",
                  // Tablets have no room for these; both are in the footer
                  (link.href === "/distribution" || link.href === "/live-shipping-tracker") &&
                    "hidden lg:block",
                  isNavActive(pathname, link.href)
                    ? "text-primary"
                    : "text-dark-gray hover:text-primary",
                )}
              >
                {link.label}
              </Link>
            ))}
            <NavMenu
              panelClassName="w-48 p-1.5"
              triggerClassName="font-medium text-dark-gray hover:text-primary"
              trigger={(open) => (
                <>
                  More
                  <ChevronDown
                    className={cn("h-4 w-4 transition-transform", open && "rotate-180")}
                  />
                </>
              )}
            >
              {MORE_LINKS.map((link) => (
                <Link key={link.href} href={link.href} className={ACCOUNT_LINK}>
                  {link.label}
                </Link>
              ))}
            </NavMenu>
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <HeaderLocationSelector />
            <CurrencySwitcher compact />
          </div>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t border-border bg-white md:hidden"
          >
            <div className="container-main max-h-[calc(100dvh-8rem)] space-y-3 overflow-y-auto py-3">
              <nav aria-label="Main" className="flex flex-col">
                {[{ href: "/categories", label: "Categories" }, ...NAV_LINKS, ...MORE_LINKS].map(
                  (link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex min-h-11 items-center rounded-lg px-3 text-base font-medium",
                        isNavActive(pathname, link.href)
                          ? "bg-primary-muted text-primary"
                          : "text-dark-gray hover:bg-light-gray",
                      )}
                    >
                      {link.label}
                    </Link>
                  ),
                )}
              </nav>
              <div className="border-t border-border pt-3">
                <Link
                  href="/wishlist"
                  onClick={() => setMobileOpen(false)}
                  className={ACCOUNT_LINK}
                >
                  <Heart className="h-4 w-4 text-secondary" />
                  Wishlist{favoritesCount > 0 ? ` (${favoritesCount})` : ""}
                </Link>
                {signedIn ? (
                  <div className="flex items-center gap-3 px-3 py-2">
                    <UserButton />
                    <Link
                      href={dashboardPath}
                      className="flex-1 text-sm font-semibold text-secondary hover:underline"
                    >
                      {portal.kind === "ready" ? "Go to Dashboard" : dashboardLabel}
                    </Link>
                  </div>
                ) : isGuest ? (
                  <GuestAccountLinks onLogin={openLoginModal} />
                ) : null}
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
                <HeaderLocationSelector />
                <CurrencySwitcher compact />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <LoginModal />
      <EnquiryDrawer />
    </header>
  );
}
