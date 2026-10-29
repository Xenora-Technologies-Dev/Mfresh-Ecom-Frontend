"use server";

import { auth, clerkClient } from "@clerk/nextjs/server";
import {
  isOnboardingComplete,
  parsePortalRole,
  type SignupPortalRole,
} from "@/lib/auth/roles";

export type OnboardingResult =
  | {
      ok: true;
      organizationId: string;
      portalRole: SignupPortalRole | "admin";
      /** false when the backend Customer/Supplier link failed (retried later). */
      backendLinked?: boolean;
    }
  | { ok: false; error: string };

function asString(value: FormDataEntryValue | null | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

function asBuyerSeller(value: unknown): SignupPortalRole | null {
  const role = parsePortalRole(value);
  return role === "buyer" || role === "seller" ? role : null;
}

/**
 * Create/link the backend Customer (buyer) or Supplier (seller) so the admin
 * portal sees the sign-up (journey F25). Best effort: onboarding must not fail
 * because the API is cold-starting; the backend also links on first enquiry.
 */
async function linkBackendAccount(profile: {
  businessName: string;
  contactName: string;
  country: string;
  phone: string;
}): Promise<boolean> {
  const base = process.env.NEXT_PUBLIC_API_URL;
  if (!base) return false;
  try {
    const { getToken } = await auth();
    const token = await getToken();
    if (!token) return false;
    const res = await fetch(`${base}/account/onboard`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(process.env.INTERNAL_API_KEY
          ? { "x-internal-key": process.env.INTERNAL_API_KEY }
          : {}),
      },
      body: JSON.stringify(profile),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function completeOnboarding(
  formData: FormData,
): Promise<OnboardingResult> {
  const { isAuthenticated, userId } = await auth();

  if (!isAuthenticated || !userId) {
    return { ok: false, error: "You must be signed in to continue." };
  }

  const client = await clerkClient();
  const user = await client.users.getUser(userId);
  const unsafe = user.unsafeMetadata as Record<string, unknown>;
  const publicMeta = user.publicMetadata as Record<string, unknown>;
  const currentRole = parsePortalRole(publicMeta.portalRole);

  // Ops admins never onboard on the storefront (journey F04). Leave their
  // metadata untouched; the UI shows the admin notice instead.
  if (currentRole === "admin") {
    return { ok: true, organizationId: "", portalRole: "admin" };
  }

  // Emails on the backend ADMIN_EMAIL_ALLOWLIST are admins there; record it in
  // Clerk too so the storefront and admin portal agree (journey F34). The
  // variable is server-only on Netlify (same value as on Render).
  const allowlist = new Set(
    (process.env.ADMIN_EMAIL_ALLOWLIST ?? "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
  const emails = user.emailAddresses
    .filter((e) => e.verification?.status === "verified")
    .map((e) => e.emailAddress.toLowerCase());
  if (allowlist.size && emails.some((e) => allowlist.has(e))) {
    await client.users.updateUserMetadata(userId, {
      publicMetadata: { ...publicMeta, portalRole: "admin", onboardingComplete: true },
    });
    return { ok: true, organizationId: "", portalRole: "admin" };
  }

  // Already done with a valid role: nothing to change (idempotent re-submit).
  // A user marked complete but with a missing/invalid role falls through so
  // they can finish instead of looping (journey F08/F26).
  const settledRole = asBuyerSeller(currentRole);
  if (isOnboardingComplete(publicMeta.onboardingComplete) && settledRole) {
    return { ok: true, organizationId: "", portalRole: settledRole };
  }

  const organizationName =
    asString(formData.get("organizationName")) ||
    (typeof unsafe.organizationName === "string" ? unsafe.organizationName : "");
  const country =
    asString(formData.get("country")) ||
    (typeof unsafe.country === "string" ? unsafe.country : "");
  const whatsapp =
    asString(formData.get("whatsapp")) ||
    (typeof unsafe.whatsapp === "string" ? unsafe.whatsapp : "");

  // A role already set server-side (e.g. by an admin) wins over the form;
  // switching roles goes through a role request (journey F35).
  const portalRole =
    settledRole ??
    asBuyerSeller(asString(formData.get("portalRole"))) ??
    asBuyerSeller(unsafe.portalRole);

  if (!portalRole) {
    return {
      ok: false,
      error: "Select a portal role (Buyer or Seller) to continue.",
    };
  }
  if (!organizationName) {
    return { ok: false, error: "Organization name is required." };
  }
  if (!country) {
    return { ok: false, error: "Country is required." };
  }

  try {
    // Reuse an organization from an earlier (interrupted or double-submitted)
    // run instead of creating a duplicate (journey F24).
    const memberships = await client.users.getOrganizationMembershipList({
      userId,
      limit: 100,
    });
    const reusable =
      memberships.data.find(
        (m) =>
          m.organization.name.trim().toLowerCase() ===
          organizationName.toLowerCase(),
      ) ?? memberships.data.find((m) => m.role === "org:admin");

    const organization = reusable
      ? reusable.organization
      : await client.organizations.createOrganization({
          name: organizationName,
          createdBy: userId,
          publicMetadata: { country, whatsapp: whatsapp || "", portalRole },
        });

    await client.users.updateUserMetadata(userId, {
      publicMetadata: {
        ...publicMeta,
        onboardingComplete: true,
        portalRole,
        organizationName,
        country,
        whatsapp: whatsapp || "",
      },
      unsafeMetadata: {
        ...unsafe,
        organizationName,
        country,
        whatsapp,
        portalRole,
      },
    });

    const contactName =
      [user.firstName, user.lastName].filter(Boolean).join(" ").trim() ||
      organizationName;
    const backendLinked = await linkBackendAccount({
      businessName: organizationName,
      contactName,
      country,
      phone: whatsapp,
    });

    return {
      ok: true,
      organizationId: organization.id,
      portalRole,
      backendLinked,
    };
  } catch {
    return {
      ok: false,
      error: "Could not finish organization setup. Please try again.",
    };
  }
}
