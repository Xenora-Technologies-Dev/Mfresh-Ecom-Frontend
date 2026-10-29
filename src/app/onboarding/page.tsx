"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useOrganizationList, useUser } from "@clerk/nextjs";
import { Building2, Phone, ArrowRight } from "lucide-react";
import { AuthBrandPanel } from "@/components/auth/auth-brand-panel";
import { CountrySelect } from "@/components/auth/country-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  getDashboardPath,
  parsePortalRole,
  resolvePortalState,
  type SignupPortalRole,
} from "@/lib/auth/roles";
import { AdminNotice } from "@/components/auth/admin-notice";
import { TimedLoader } from "@/components/shared/timed-loader";
import { completeOnboarding } from "./_actions";

export default function OnboardingPage() {
  const router = useRouter();
  const { isLoaded, isSignedIn, user } = useUser();
  const { setActive, isLoaded: orgsLoaded } = useOrganizationList();

  const unsafe = (user?.unsafeMetadata ?? {}) as Record<string, unknown>;
  const publicMeta = (user?.publicMetadata ?? {}) as Record<string, unknown>;

  const state = resolvePortalState(isLoaded, isSignedIn, publicMeta);
  // A role set server-side (by an admin) is fixed; otherwise the visitor picks.
  const lockedRole =
    state.kind === "needs-onboarding" ? state.role : null;

  const initialRole =
    lockedRole ||
    parsePortalRole(unsafe.portalRole) ||
    "buyer";

  const [portalRole, setPortalRole] = useState<SignupPortalRole>(
    initialRole === "admin" ? "buyer" : (initialRole as SignupPortalRole),
  );
  const [organizationName, setOrganizationName] = useState(
    typeof unsafe.organizationName === "string" ? unsafe.organizationName : "",
  );
  const [country, setCountry] = useState(
    typeof unsafe.country === "string" ? unsafe.country : "",
  );
  const [whatsapp, setWhatsapp] = useState(
    typeof unsafe.whatsapp === "string" ? unsafe.whatsapp : "",
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [autoRunning, setAutoRunning] = useState(false);

  const alreadyComplete = state.kind === "ready";
  const isAdminAccount = state.kind === "admin";
  const readyRole = state.kind === "ready" ? state.role : null;

  useEffect(() => {
    if (state.kind === "guest") {
      router.replace(`/login?redirect_url=${encodeURIComponent("/onboarding")}`);
      return;
    }
    if (readyRole) router.replace(getDashboardPath(readyRole));
  }, [readyRole, router, state.kind]);

  // Auto-finalize when signup already collected org details.
  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user || !orgsLoaded || alreadyComplete) return;
    if (isAdminAccount) return;
    if (autoRunning || loading) return;

    const hasPrefill =
      typeof unsafe.organizationName === "string" &&
      unsafe.organizationName.trim() &&
      typeof unsafe.country === "string" &&
      unsafe.country.trim() &&
      (lockedRole ||
        unsafe.portalRole === "buyer" ||
        unsafe.portalRole === "seller");

    if (!hasPrefill) return;

    const run = async () => {
      setAutoRunning(true);
      setLoading(true);
      const formData = new FormData();
      formData.set("organizationName", String(unsafe.organizationName));
      formData.set("country", String(unsafe.country));
      formData.set(
        "whatsapp",
        typeof unsafe.whatsapp === "string" ? unsafe.whatsapp : "",
      );
      formData.set("portalRole", String(lockedRole ?? unsafe.portalRole));

      const res = await completeOnboarding(formData);
      if (!res.ok) {
        setError(res.error);
        setAutoRunning(false);
        setLoading(false);
        return;
      }

      await user.reload();
      if (res.organizationId && setActive) {
        await setActive({ organization: res.organizationId });
      }
      if (res.portalRole !== "admin") router.replace(getDashboardPath(res.portalRole));
    };

    void run();
  }, [
    alreadyComplete,
    autoRunning,
    isAdminAccount,
    isLoaded,
    isSignedIn,
    loading,
    lockedRole,
    orgsLoaded,
    router,
    setActive,
    unsafe.country,
    unsafe.organizationName,
    unsafe.portalRole,
    unsafe.whatsapp,
    user,
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setError("");
    setLoading(true);

    const formData = new FormData();
    formData.set("organizationName", organizationName.trim());
    formData.set("country", country.trim());
    formData.set("whatsapp", whatsapp.trim());
    formData.set("portalRole", portalRole);

    const res = await completeOnboarding(formData);
    if (!res.ok) {
      setError(res.error);
      setLoading(false);
      return;
    }

    await user.reload();
    if (res.organizationId && setActive) {
      await setActive({ organization: res.organizationId });
    }
    if (res.portalRole !== "admin") router.replace(getDashboardPath(res.portalRole));
  };

  if (isAdminAccount) {
    return <AdminNotice email={user?.primaryEmailAddress?.emailAddress} />;
  }
  if (state.kind === "loading") {
    return <TimedLoader label="Loading your account…" />;
  }
  if (state.kind === "guest") {
    return <TimedLoader label="Redirecting to sign in…" allowSignOut={false} />;
  }
  if (alreadyComplete) {
    return <TimedLoader label="Opening your dashboard…" />;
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
            <h2 className="text-2xl font-bold text-dark-gray">Organization details</h2>
            <p className="mt-2 text-sm text-muted">
              Confirm your organization so we can open your{" "}
              {portalRole === "seller" ? "seller" : "buyer"} dashboard.
            </p>
          </div>

          {autoRunning ? (
            <div className="flex flex-col items-center gap-3 py-10">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              <p className="text-sm text-muted">Setting up your organization…</p>
              {error && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="organizationName">Organization name</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input
                    id="organizationName"
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Country</Label>
                <CountrySelect value={country} onChange={setCountry} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="whatsapp">
                  WhatsApp number <span className="font-normal text-muted">(optional)</span>
                </Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input
                    id="whatsapp"
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    className="pl-10"
                    placeholder="+971 50 000 0000"
                  />
                </div>
              </div>

              {lockedRole ? (
                <p className="text-xs text-muted">
                  Account type:{" "}
                  <span className="font-semibold text-primary">
                    {lockedRole === "seller" ? "Seller" : "Buyer"}
                  </span>
                </p>
              ) : (
              <div className="flex gap-2 text-xs text-muted" role="radiogroup" aria-label="Account type">
                <button
                  type="button"
                  className={portalRole === "buyer" ? "font-semibold text-primary" : ""}
                  onClick={() => setPortalRole("buyer")}
                >
                  Buyer
                </button>
                <span>·</span>
                <button
                  type="button"
                  className={portalRole === "seller" ? "font-semibold text-primary" : ""}
                  onClick={() => setPortalRole("seller")}
                >
                  Seller
                </button>
              </div>
              )}

              {error && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
              )}

              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? "Saving..." : "Open dashboard"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
