import { PRICE_TERM, PRICE_UNIT } from "@/lib/price-basis";

export const DEFAULT_WHATSAPP_GREETING =
  "Hello M Fresh, I would like a quote for:";

/** The WhatsApp number on mfresh.ae. Used until a number is set in Admin. */
export const DEFAULT_WHATSAPP_NUMBER = "971509804839";

export interface EnquiryDetails {
  name: string;
  company: string;
  deliverTo: string;
  note: string;
}

export const EMPTY_ENQUIRY_DETAILS: EnquiryDetails = {
  name: "",
  company: "",
  deliverTo: "",
  note: "",
};

export interface EnquiryLine {
  name: string;
  slug: string;
  code?: string;
  quantity: number;
  moqUnit: string;
  price: number;
  currency: string;
}

export function whatsappLink(number: string, text?: string): string {
  const base = `https://wa.me/${number}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/**
 * Short reference staff can match with the Admin log. It comes from the
 * enquiry's own UUID, so reopening the same enquiry keeps its reference.
 */
export function enquiryReference(key: string): string {
  // No 0, 1, I or O: they are easily misread
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const hex = key.replace(/-/g, "");
  let ref = "";
  for (let i = 0; i < 7; i++) {
    ref += alphabet[parseInt(hex.slice(i * 2, i * 2 + 2), 16) % 32];
  }
  return `WA-${ref}`;
}

export function buildEnquiryMessage({
  greeting,
  lines,
  details,
  reference,
  showPrices,
  siteUrl,
}: {
  greeting: string;
  lines: EnquiryLine[];
  details: EnquiryDetails;
  reference: string;
  showPrices: boolean;
  /** Adds the product link when the enquiry is for one product */
  siteUrl?: string;
}): string {
  const out = [greeting, ""];
  lines.forEach((line, i) => {
    const prefix = lines.length > 1 ? `${i + 1}. ` : "";
    out.push(`${prefix}${line.name}${line.code ? ` (${line.code})` : ""}`);
    out.push(`Quantity: ${line.quantity} ${line.moqUnit}`);
    if (showPrices) {
      out.push(
        `Guide price: ${PRICE_TERM} ${line.currency} ${line.price}/${PRICE_UNIT}`,
      );
    }
    if (lines.length === 1 && siteUrl) {
      out.push(`${siteUrl}/products/${line.slug}`);
    }
    out.push("");
  });

  const fields: [string, string][] = [
    ["Name", details.name],
    ["Company", details.company],
    ["Deliver to", details.deliverTo],
    ["Note", details.note],
  ];
  for (const [label, value] of fields) {
    if (value.trim()) out.push(`${label}: ${value.trim()}`);
  }
  out.push(`Ref: ${reference}`);
  return out.join("\n");
}
