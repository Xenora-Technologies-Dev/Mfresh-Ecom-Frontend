import { api } from "./client";
import { getPublicSiteUrl } from "@/lib/constants";

export interface LeadPayload {
  type:
    | "contact"
    | "buyer"
    | "seller"
    | "newsletter"
    | "wishlist"
    | "quote"
    | "distribution"
    | "role_request";
  contactName: string;
  email: string;
  businessName?: string;
  phone?: string;
  businessType?: string;
  subject?: string;
  message?: string;
  country?: string;
  /** Structured data (stored as JSON on the lead; shown to admins). */
  details?: Record<string, unknown>;
  /** Cloudflare Turnstile token when bot protection is enabled. */
  captchaToken?: string;
}

export async function submitLead(payload: LeadPayload) {
  return api<{ id: string }>("/public/leads", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function submitQuickQuote(payload: {
  firstName: string;
  lastName: string;
  companyName: string;
  email: string;
  dialCode: string;
  phone: string;
  quantity: number;
  targetPrice?: number | null;
  message?: string;
  captchaToken?: string;
  product: {
    id: string;
    name: string;
    slug: string;
    price: number;
    currency: string;
    moq: number;
    moqUnit: string;
    country: string;
    image: string;
    categoryName: string;
  };
}) {
  return submitLead({
    type: "quote",
    contactName: `${payload.firstName} ${payload.lastName}`.trim(),
    email: payload.email,
    businessName: payload.companyName,
    phone: `${payload.dialCode} ${payload.phone}`.trim(),
    country: payload.product.country,
    subject: `Quick Quote: ${payload.product.name}`,
    businessType: "quote",
    captchaToken: payload.captchaToken,
    message: [
      `Quick quote for ${payload.product.name}`,
      `Quantity: ${payload.quantity} ${payload.product.moqUnit}`,
      payload.targetPrice != null
        ? `Target price: ${payload.targetPrice} ${payload.product.currency} / ${payload.product.moqUnit}`
        : null,
      payload.message?.trim() ? `Note: ${payload.message.trim()}` : null,
    ]
      .filter(Boolean)
      .join("\n"),
    details: {
      kind: "quote",
      firstName: payload.firstName,
      lastName: payload.lastName,
      dialCode: payload.dialCode,
      phone: payload.phone,
      quantity: payload.quantity,
      targetPrice: payload.targetPrice ?? null,
      note: payload.message ?? "",
      product: payload.product,
    },
  });
}

export async function shareWishlist(payload: {
  contactName: string;
  email: string;
  phone: string;
  country: string;
  companyName: string;
  products: {
    id: string;
    name: string;
    slug: string;
    price: number;
    currency: string;
    country: string;
    image: string;
  }[];
  captchaToken?: string;
}) {
  const siteUrl = getPublicSiteUrl();
  return submitLead({
    type: "wishlist",
    contactName: payload.contactName,
    email: payload.email,
    phone: payload.phone,
    country: payload.country,
    businessName: payload.companyName,
    subject: `Wishlist Share (${payload.products.length} items)`,
    businessType: "wishlist",
    captchaToken: payload.captchaToken,
    message: payload.products
      .map((p) => `- ${p.name}: ${siteUrl}/products/${p.slug}`)
      .join("\n"),
    details: {
      kind: "wishlist",
      productIds: payload.products.map((p) => p.id),
      products: payload.products.map((p) => ({
        ...p,
        url: `${siteUrl}/products/${p.slug}`,
      })),
    },
  });
}

export interface LeadRecord {
  id: string;
  type: string;
  contactName: string;
  email: string;
  subject?: string | null;
  status?: string | null;
  isRead?: boolean;
  createdAt: string;
  updatedAt?: string;
  message?: string | null;
  businessName?: string | null;
  phone?: string | null;
  country?: string | null;
  adminNotes?: string | null;
  details?: Record<string, unknown> | null;
}

export function getMyLead(id: string) {
  return api<LeadRecord>(`/leads/${encodeURIComponent(id)}`);
}

/** Signed-in buyer asks to also sell (or the reverse). Reviewed by admins. */
export function requestRoleChange(payload: {
  requestedRole: "buyer" | "seller";
  currentRole: string | null;
  contactName: string;
  email: string;
  businessName?: string;
  message?: string;
}) {
  return submitLead({
    type: "role_request",
    contactName: payload.contactName,
    email: payload.email,
    businessName: payload.businessName,
    subject: `Role request: ${payload.currentRole ?? "none"} → ${payload.requestedRole}`,
    message:
      payload.message?.trim() ||
      `Please enable ${payload.requestedRole} access on my account.`,
    details: {
      kind: "role_request",
      requestedRole: payload.requestedRole,
      currentRole: payload.currentRole,
    },
  });
}

export function listMyLeads(params: { limit?: number; type?: string } = {}) {
  const sp = new URLSearchParams();
  if (params.limit) sp.set("limit", String(params.limit));
  if (params.type) sp.set("type", params.type);
  const q = sp.toString() ? `?${sp}` : "";
  return api<{ data: LeadRecord[]; meta: { total: number } }>(`/leads${q}`);
}
