"use client";

import { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useUser, UserButton, useClerk } from "@clerk/nextjs";
import { LayoutDashboard, ClipboardList, LogOut } from "lucide-react";
import {
  getDashboardPath,
  resolvePortalState,
  type PortalRole,
} from "@/lib/auth/roles";
import { AdminNotice } from "@/components/auth/admin-notice";
import { TimedLoader } from "@/components/shared/timed-loader";

function DashboardSidebar({ role }: { role: PortalRole }) {
  const dashboardHref = getDashboardPath(role);
  const links = [
    { label: "Dashboard", href: dashboardHref, icon: LayoutDashboard },
    {
      label: role === "seller" ? "My listings" : "My enquiries",
      href: role === "seller" ? `${dashboardHref}#enquiries` : "/buyer/enquiries",
      icon: ClipboardList,
    },
  ];

  return (
    <aside className="hidden w-56 shrink-0 border-r border-border bg-white/60 px-3 py-6 sm:block">
      <nav className="space-y-1">
        {links.map((link) => (
          <Link
            key={link.label}
            href={link.href}
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-dark-gray transition-colors hover:bg-primary/5 hover:text-primary"
          >
            <link.icon className="h-4 w-4" />
            {link.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoaded, isSignedIn } = useUser();
  const { signOut } = useClerk();

  const state = resolvePortalState(
    isLoaded,
    isSignedIn,
    (user?.publicMetadata ?? null) as Record<string, unknown> | null,
  );
  const role = state.kind === "ready" ? state.role : null;
  // A buyer on /seller (or the reverse) goes to their own dashboard.
  const home = role ? getDashboardPath(role) : null;
  const wrongDashboard = Boolean(home && pathname && !pathname.startsWith(home));

  useEffect(() => {
    if (state.kind === "guest") {
      router.replace(`/login?redirect_url=${encodeURIComponent(pathname || "/buyer")}`);
    } else if (state.kind === "needs-onboarding") {
      router.replace("/onboarding");
    } else if (wrongDashboard && home) {
      router.replace(home);
    }
  }, [home, pathname, router, state.kind, wrongDashboard]);

  if (state.kind === "admin") {
    return <AdminNotice email={user?.primaryEmailAddress?.emailAddress} />;
  }
  if (!role || wrongDashboard) {
    return (
      <div className="bg-fresh-mint">
        <TimedLoader
          label={state.kind === "loading" ? "Loading your workspace…" : "Redirecting…"}
          allowSignOut={state.kind !== "guest"}
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-fresh-mint">
      <header className="sticky top-0 z-30 border-b border-border bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <Image src="/logo.png" alt="MFresh" width={120} height={40} className="h-8 w-auto" />
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm font-medium capitalize text-muted sm:inline">
              {role === "seller" ? "Seller" : "Buyer"} workspace
            </span>
            <UserButton />
            <button
              type="button"
              onClick={() => void signOut({ redirectUrl: "/" })}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-dark-gray transition-colors hover:bg-light-gray hover:text-primary"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1">
        <DashboardSidebar role={role} />
        <main className="flex-1 px-4 py-8 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
