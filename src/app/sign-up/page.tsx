"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSignUp, useUser } from "@clerk/nextjs";
import {
  AtSign,
  Building2,
  Mail,
  Lock,
  User,
  Phone,
  ShoppingBag,
  Store,
  ArrowRight,
} from "lucide-react";
import { AuthBrandPanel } from "@/components/auth/auth-brand-panel";
import { CountrySelect } from "@/components/auth/country-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  getDashboardPath,
  parsePortalRole,
  resolvePortalState,
  type SignupPortalRole,
} from "@/lib/auth/roles";
import { AdminNotice } from "@/components/auth/admin-notice";
import { RoleRequestPanel } from "@/components/auth/role-request-panel";
import { TimedLoader } from "@/components/shared/timed-loader";

const roles: {
  id: SignupPortalRole;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}[] = [
  {
    id: "buyer",
    title: "Buyer",
    description: "Source products and manage procurement.",
    icon: ShoppingBag,
    accent: "border-primary/30 bg-primary/5 text-primary ring-primary/20",
  },
  {
    id: "seller",
    title: "Seller",
    description: "List products and grow your supply business.",
    icon: Store,
    accent: "border-secondary/30 bg-secondary/5 text-secondary ring-secondary/20",
  },
];

function isAlreadyVerifiedError(error: { message?: string; code?: string } | null | undefined) {
  if (!error) return false;
  const code = (error.code ?? "").toLowerCase();
  const message = (error.message ?? "").toLowerCase();
  return (
    code.includes("already_verified") ||
    code.includes("verification_already") ||
    message.includes("already been verified") ||
    message.includes("already verified")
  );
}

function SignUpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isLoaded: userLoaded, isSignedIn, user } = useUser();
  const { signUp, errors, fetchStatus } = useSignUp();

  const preselectedRole = parsePortalRole(searchParams.get("role"));
  const state = resolvePortalState(
    userLoaded,
    isSignedIn,
    (user?.publicMetadata ?? null) as Record<string, unknown> | null,
  );
  const wantsOtherRole =
    state.kind === "ready" &&
    (preselectedRole === "buyer" || preselectedRole === "seller") &&
    preselectedRole !== state.role;

  const [portalRole, setPortalRole] = useState<SignupPortalRole>(
    preselectedRole && preselectedRole !== "admin" ? preselectedRole : "buyer",
  );
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [country, setCountry] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [code, setCode] = useState("");
  const [pendingVerification, setPendingVerification] = useState(false);
  const [error, setError] = useState("");
  // Consent must be an explicit opt-in (journey F38).
  const [legalAccepted, setLegalAccepted] = useState(false);
  const finalizingRef = useRef(false);

  const loading = fetchStatus === "fetching";

  const splitName = (full: string) => {
    const parts = full.trim().split(/\s+/);
    return {
      firstName: parts[0] || "User",
      lastName: parts.slice(1).join(" ") || undefined,
    };
  };

  const navigateAfterSignUp = useCallback(
    (decorateUrl: (url: string) => string) => {
      const url = decorateUrl("/onboarding");
      if (url.startsWith("http")) {
        window.location.href = url;
      } else {
        router.push(url);
      }
    },
    [router],
  );

  /**
   * Satisfy remaining Clerk requirements (e.g. legal_accepted), then activate the session.
   * SignUpFuture mutates in place after each API call — always read status/missingFields after awaits.
   */
  const finishSignUp = useCallback(async () => {
    if (finalizingRef.current) return;
    finalizingRef.current = true;
    setError("");

    try {
      // Email verified but Clerk still needs required fields (username, legal_accepted, …).
      if (signUp.status === "missing_requirements") {
        const missing = [...(signUp.missingFields ?? [])];
        const patch: { legalAccepted?: boolean; username?: string } = {};

        if (missing.includes("legal_accepted")) {
          patch.legalAccepted = true;
        }
        if (missing.includes("username") && username.trim()) {
          patch.username = username.trim();
        }

        if (Object.keys(patch).length > 0) {
          const { error: updateError } = await signUp.update(patch);
          if (updateError) {
            setError(updateError.message || "Could not complete required account fields.");
            return;
          }
        }

        if (
          signUp.status === "missing_requirements" &&
          (signUp.missingFields?.length ?? 0) > 0
        ) {
          setError(
            `Additional information required: ${signUp.missingFields.join(", ").replaceAll("_", " ")}.`,
          );
          return;
        }
      }

      if (signUp.status !== "complete") {
        setError(
          `Sign-up is not complete yet${
            signUp.missingFields?.length
              ? ` (missing: ${signUp.missingFields.join(", ").replaceAll("_", " ")})`
              : signUp.unverifiedFields?.length
                ? ` (unverified: ${signUp.unverifiedFields.join(", ").replaceAll("_", " ")})`
                : ""
          }.`,
        );
        return;
      }

      const { error: finalizeError } = await signUp.finalize({
        navigate: ({ decorateUrl }) => navigateAfterSignUp(decorateUrl),
      });

      if (finalizeError) {
        setError(finalizeError.message || "Could not activate your session.");
      }
    } finally {
      finalizingRef.current = false;
    }
  }, [navigateAfterSignUp, signUp, username]);

  // If Clerk marks the attempt complete (e.g. after verify), activate the session.
  // Signed-in visitors never see the form (journey F04/F10): admins get the
  // admin notice, finished accounts go to their dashboard (or a role request
  // when they asked for the other role), everyone else finishes onboarding.
  const signedInTarget =
    state.kind === "needs-onboarding"
      ? "/onboarding"
      : state.kind === "ready" && !wantsOtherRole
        ? getDashboardPath(state.role)
        : null;

  useEffect(() => {
    if (signedInTarget) {
      router.replace(signedInTarget);
      return;
    }
    if (!isSignedIn && signUp.status === "complete" && !finalizingRef.current) {
      void finishSignUp();
    }
  }, [finishSignUp, isSignedIn, router, signUp.status, signedInTarget]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!organizationName.trim()) {
      setError("Organization name is required.");
      return;
    }
    if (!country.trim()) {
      setError("Country is required.");
      return;
    }
    if (!username.trim()) {
      setError("Username is required.");
      return;
    }
    if (!legalAccepted) {
      setError("Please accept the Terms of Service and Privacy Policy.");
      return;
    }

    const { firstName, lastName } = splitName(name);

    const { error: createError } = await signUp.password({
      emailAddress: email.trim(),
      password,
      username: username.trim(),
      firstName,
      lastName,
      legalAccepted: true,
      unsafeMetadata: {
        portalRole,
        organizationName: organizationName.trim(),
        country: country.trim(),
        whatsapp: whatsapp.trim(),
      },
    });

    if (createError) {
      setError(createError.message || "Sign up failed. Please try again.");
      return;
    }

    if (signUp.status === "complete") {
      await finishSignUp();
      return;
    }

    // Still need email verification — or other missing fields.
    if (signUp.unverifiedFields.includes("email_address")) {
      const { error: sendError } = await signUp.verifications.sendEmailCode();
      if (sendError) {
        setError(sendError.message || "Could not send verification code.");
        return;
      }
      setPendingVerification(true);
      return;
    }

    // No email left to verify — try to finish (e.g. only legal was missing and already set).
    await finishSignUp();
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const { error: verifyError } = await signUp.verifications.verifyEmailCode({
      code: code.trim(),
    });

    // Code already consumed on a prior attempt — continue to finalize instead of blocking.
    if (verifyError && !isAlreadyVerifiedError(verifyError)) {
      setError(verifyError.message || "Invalid verification code.");
      return;
    }

    await finishSignUp();
  };

  const needsEmailCode =
    pendingVerification ||
    (signUp.status === "missing_requirements" &&
      signUp.unverifiedFields.includes("email_address"));

  if (state.kind === "admin") {
    return <AdminNotice email={user?.primaryEmailAddress?.emailAddress} />;
  }
  if (state.kind === "ready" && wantsOtherRole && user) {
    const meta = (user.publicMetadata ?? {}) as Record<string, unknown>;
    return (
      <RoleRequestPanel
        currentRole={state.role}
        requestedRole={preselectedRole as SignupPortalRole}
        email={user.primaryEmailAddress?.emailAddress ?? ""}
        name={user.fullName || user.primaryEmailAddress?.emailAddress || "User"}
        company={typeof meta.organizationName === "string" ? meta.organizationName : undefined}
      />
    );
  }
  // Signed in and redirecting, or Clerk still loading: never a bare spinner.
  if (isSignedIn) {
    return <TimedLoader label="Opening your account…" />;
  }

  const fieldError =
    errors.fields.emailAddress?.message ||
    errors.fields.username?.message ||
    errors.fields.password?.message ||
    errors.fields.code?.message ||
    error;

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
            <h2 className="text-2xl font-bold text-dark-gray">
              {needsEmailCode ? "Verify your email" : "Create your account"}
            </h2>
            <p className="mt-2 text-sm text-muted">
              {needsEmailCode
                ? "Enter the code we sent to your email to finish signing up."
                : "Sign up as a buyer to source products, or a seller to list your catalog."}
            </p>
          </div>

          {needsEmailCode ? (
            <form onSubmit={handleVerify} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="code">Verification code</Label>
                <Input
                  id="code"
                  name="code"
                  inputMode="numeric"
                  placeholder="123456"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                />
              </div>
              {fieldError && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{fieldError}</p>
              )}
              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? "Verifying..." : "Verify and continue"}
                <ArrowRight className="h-4 w-4" />
              </Button>
              <button
                type="button"
                className="w-full text-center text-xs text-primary hover:underline"
                onClick={() => void signUp.verifications.sendEmailCode()}
              >
                Resend code
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {roles.map((role) => (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setPortalRole(role.id)}
                    className={cn(
                      "flex flex-col items-center gap-2 rounded-xl border-2 p-3 text-center transition-all",
                      portalRole === role.id
                        ? cn(role.accent, "ring-2")
                        : "border-border bg-white text-muted hover:border-primary/20",
                    )}
                  >
                    <role.icon className="h-5 w-5" />
                    <span className="text-xs font-semibold">{role.title}</span>
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="organizationName">Organization name</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input
                    id="organizationName"
                    placeholder="Your company name"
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
                    placeholder="+971 50 000 0000"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="name">Full name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input
                    id="name"
                    placeholder="Your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="username">Username</Label>
                <div className="relative">
                  <AtSign className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input
                    id="username"
                    name="username"
                    autoComplete="username"
                    placeholder="yourusername"
                    value={username}
                    onChange={(e) =>
                      setUsername(e.target.value.replace(/\s+/g, "").toLowerCase())
                    }
                    className="pl-10"
                    required
                    minLength={3}
                    maxLength={64}
                  />
                </div>
                <p className="text-xs text-muted">
                  Letters, numbers, and underscores. Used to sign in with Clerk.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10"
                    required
                    minLength={8}
                  />
                </div>
              </div>

              <label className="flex items-start gap-2 text-xs text-muted">
                <input
                  type="checkbox"
                  checked={legalAccepted}
                  onChange={(e) => setLegalAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-border"
                />
                <span>
                  I agree to the{" "}
                  <Link href="/terms" className="font-medium text-primary hover:underline">
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link href="/privacy" className="font-medium text-primary hover:underline">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>

              {/* Clerk bot protection widget mount point */}
              <div id="clerk-captcha" />

              {fieldError && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{fieldError}</p>
              )}

              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? "Creating account..." : "Create account"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          )}

          <p className="mt-6 text-center text-xs text-muted">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function SignUpPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      }
    >
      <SignUpForm />
    </Suspense>
  );
}
