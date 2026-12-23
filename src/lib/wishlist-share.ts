import type { Product } from "@/types";
import { PRICE_TERM, PRICE_UNIT } from "@/lib/price-basis";
import {
  MFRESH_WEBSITE,
  SITE_NAME,
  SITE_TAGLINE,
  getPublicSiteUrl,
} from "@/lib/constants";

function productUrl(product: Product): string {
  return `${getPublicSiteUrl()}/products/${product.slug}`;
}

export function buildWishlistShareText(products: Product[]): string {
  const lines = [
    "Sharing my M Fresh wishlist",
    "",
    `${SITE_NAME} — ${SITE_TAGLINE}`,
    "",
  ];

  if (products.length === 0) {
    lines.push("(No products in wishlist yet)");
  } else {
    lines.push(`I saved ${products.length} product${products.length > 1 ? "s" : ""}:`);
    lines.push("");
    for (const [i, p] of products.entries()) {
      const price = `${PRICE_TERM} ${p.currency} ${p.price}/${PRICE_UNIT}`;
      const origin = p.country ? ` · Origin: ${p.country}` : "";
      lines.push(`${i + 1}. ${p.name}`);
      lines.push(`   ${price}${origin}`);
      lines.push(`   ${productUrl(p)}`);
      lines.push("");
    }
  }

  lines.push("Browse more on M Fresh:");
  lines.push(MFRESH_WEBSITE);
  return lines.join("\n").trim();
}

export async function shareWishlistExternally(
  products: Product[],
): Promise<"shared" | "copied"> {
  const text = buildWishlistShareText(products);

  if (typeof navigator !== "undefined" && navigator.share) {
    await navigator.share({
      title: "My M Fresh Wishlist",
      text,
      // Prefer share sheet URL attachment only when a single product link is useful;
      // the full list already contains product URLs in `text`.
    });
    return "shared";
  }

  await navigator.clipboard.writeText(text);
  return "copied";
}
