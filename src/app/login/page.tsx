"use client";

import { Suspense, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { SignIn, useUser } from "@clerk/nextjs";
import { AuthBrandPanel } from "@/components/auth/auth-brand-panel";
import { AdminNotice } from "@/components/auth/admin-notice";
import { getDashboardPath, resolvePortalState } from "@/lib/auth/roles";
import { safeRedirectPath } from "@/lib/auth/redirect";

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isLoaded, isSignedIn, user } = useUser();
  // Return the visitor to where they were (journey F28).
  const returnTo = safeRedirectPath(searchParams.get("redirect_url"));

  const state = resolvePortalState(
    isLoaded,
    isSignedIn,
    (user?.publicMetadata ?? null) as Record<string, unknown> | null,
  );

  useEffect(() => {
    if (state.kind === "needs-onboarding") {
      router.replace("/onboarding");
    } else if (state.kind === "ready") {
      router.replace(returnTo ?? getDashboardPath(state.role));
    }
  }, [returnTo, router, state]);

  const showAdminNotice = state.kind === "admin";
  if (showAdminNotice) {
    return <AdminNotice email={user?.primaryEmailAddress?.emailAddress} />;
  }

  return (
    <div className="flex min-h-screen">
      <AuthBrandPanel />

      <div className="flex flex-1 flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <div className="inline-block rounded-xl bg-white p-2 shadow-sm ring-1 ring-border">
              <Image src="/logo.png" alt="MFresh" width={120} height={40} className="h-8 w-auto" />
            </div>
          </div>

          <div className="mb-6">
            <h2 className="text-2xl font-bold text-dark-gray">Sign in as Buyer or Seller</h2>
            <p className="mt-2 text-sm text-muted">
              Access your buyer or seller dashboard to manage orders and listings.
            </p>
          </div>

          {state.kind === "ready" || state.kind === "needs-onboarding" ? (
            <p className="text-sm text-muted">Signed in. Redirecting…</p>
          ) : (
            <SignIn
              routing="hash"
              signUpUrl="/sign-up"
              forceRedirectUrl={returnTo ?? "/login"}
              fallbackRedirectUrl={returnTo ?? "/login"}
              appearance={{
                elements: {
                  rootBox: "w-full",
                  card: "w-full shadow-none border border-border",
                  headerTitle: "hidden",
                  headerSubtitle: "hidden",
                },
              }}
            />
          )}

          <p className="mt-6 text-center text-xs text-muted">
            Don&apos;t have an account?{" "}
            <Link href="/sign-up" className="font-medium text-primary hover:underline">
              Sign up as Buyer / Seller
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
