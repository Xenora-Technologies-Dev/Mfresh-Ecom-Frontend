export type PortalRole = "admin" | "buyer" | "seller";

export type SignupPortalRole = Exclude<PortalRole, "admin">;

export interface PortalUser {
  email: string;
  name: string;
  role: PortalRole;
  company?: string;
  country?: string;
  whatsapp?: string;
}

const IS_PROD = process.env.NODE_ENV === "production";

/**
 * Operations (admin) portal base URL, with any trailing `/login` stripped.
 * Falls back to the production admin domain (never localhost) in a
 * production build where it is not configured.
 */
export function getOpsPortalUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_PORTAL_URL ?? process.env.NEXT_PUBLIC_OPS_PORTAL_URL ?? "";
  const base = raw.trim().replace(/\/login\/?$/, "").replace(/\/$/, "");
  if (base) return base;
  return IS_PROD ? "https://admin.mfreshtradehub.com" : "http://localhost:3007";
}

export function getDashboardPath(role: PortalRole): string {
  switch (role) {
    case "buyer":
      return "/buyer";
    case "seller":
      return "/seller";
    case "admin":
      // Admins don't have a storefront dashboard — they get the AdminNotice
      // panel at /onboarding, which links to the ops portal.
      return "/onboarding";
    default:
      return "/";
  }
}

export function parsePortalRole(value: unknown): PortalRole | null {
  if (value === "admin" || value === "buyer" || value === "seller") return value;
  return null;
}

export function isOnboardingComplete(value: unknown): boolean {
  return value === true || value === "true";
}

/**
 * One place that decides where a visitor stands. Every page (sign-up,
 * onboarding, dashboards, cart) uses this so they cannot disagree.
 */
export type PortalState =
  | { kind: "loading" }
  | { kind: "guest" }
  | { kind: "admin" }
  /** Signed in but no valid role yet, or onboarding not finished. */
  | { kind: "needs-onboarding"; role: SignupPortalRole | null }
  | { kind: "ready"; role: SignupPortalRole };

export function resolvePortalState(
  isLoaded: boolean | undefined,
  isSignedIn: boolean | undefined,
  publicMetadata: Record<string, unknown> | null | undefined,
): PortalState {
  if (!isLoaded) return { kind: "loading" };
  if (!isSignedIn) return { kind: "guest" };
  const meta = publicMetadata ?? {};
  const role = parsePortalRole(meta.portalRole);
  if (role === "admin") return { kind: "admin" };
  if (role && isOnboardingComplete(meta.onboardingComplete)) {
    return { kind: "ready", role };
  }
  return { kind: "needs-onboarding", role };
}
