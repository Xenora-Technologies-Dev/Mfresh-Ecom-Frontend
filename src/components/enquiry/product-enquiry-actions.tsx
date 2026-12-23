"use client";

import { ClipboardCheck, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon";
import { parseProductSpecs } from "@/lib/product-specs";
import { cn } from "@/lib/utils";
import { useCartStore, type CartItem } from "@/store/cart-store";
import type { Product } from "@/types";

/** WhatsApp's dark green, as a raised key that goes down when pressed. */
export const WHATSAPP_BUTTON =
  "bg-[#075E54] text-white shadow-[0_4px_0] shadow-[#03352F] hover:bg-[#086B60] hover:shadow-[0_4px_0] hover:shadow-[#03352F] active:translate-y-[3px] active:shadow-[0_1px_0]";

/** WhatsApp's bright green, for the icon on the dark button. */
export const WHATSAPP_GLYPH = "text-[#25D366]";

function toEnquiryItem(product: Product, quantity?: number): CartItem {
  const moq = Math.max(1, product.moq || 1);
  return {
    minQuantity: moq,
    productId: product.id,
    slug: product.slug,
    name: product.name,
    code: parseProductSpecs(product.specifications).productCode,
    quantity: Math.max(moq, quantity ?? moq),
    moqUnit: product.unit,
    price: product.minPrice,
    currency: product.currency,
    image: product.image,
  };
}

interface ProductEnquiryActionsProps {
  product: Product;
  /** Defaults to the product's minimum order */
  quantity?: number;
  /** "card": WhatsApp and a list button; "page": full-width buttons; "bar": WhatsApp only */
  variant?: "card" | "page" | "bar";
  className?: string;
}

export function ProductEnquiryActions({
  product,
  quantity,
  variant = "card",
  className,
}: ProductEnquiryActionsProps) {
  const inList = useCartStore((s) =>
    s.items.some((i) => i.productId === product.id),
  );
  const addItem = useCartStore((s) => s.addItem);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const openDirect = useCartStore((s) => s.openDirect);

  if (product.soldOut || product.isActive === false) {
    return (
      <div className={className}>
        <Button
          disabled
          variant="outline"
          size={variant === "card" ? "sm" : "lg"}
          className="w-full"
        >
          {product.soldOut ? "Sold out" : "Unavailable"}
        </Button>
      </div>
    );
  }

  const enquire = () => openDirect(toEnquiryItem(product, quantity));
  const add = () => {
    addItem(toEnquiryItem(product, quantity));
    toast.success("Added to your enquiry list", {
      action: { label: "View list", onClick: openDrawer },
    });
  };

  if (variant === "card") {
    return (
      <div className={cn("flex gap-2 pb-1", className)}>
        <Button
          size="sm"
          className={cn("h-10 min-w-0 flex-1 gap-1.5 px-2 sm:text-sm", WHATSAPP_BUTTON)}
          onClick={enquire}
          aria-label={`Enquire about ${product.name} on WhatsApp`}
          data-testid="card-whatsapp"
        >
          <WhatsAppIcon className={cn("h-5 w-5 shrink-0", WHATSAPP_GLYPH)} />
          WhatsApp
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="h-10 w-10 shrink-0 px-0 text-[#00702F]"
          onClick={inList ? openDrawer : add}
          aria-label={
            inList
              ? `${product.name} is in your enquiry list. View list`
              : `Add ${product.name} to enquiry list`
          }
          title={inList ? "View enquiry list" : "Add to enquiry list"}
          data-testid="add-to-enquiry"
        >
          {inList ? <ClipboardCheck className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
        </Button>
      </div>
    );
  }

  const whatsapp = (
    <Button
      size="lg"
      className={cn("w-full px-4", WHATSAPP_BUTTON, variant === "bar" && className,
        // On phones the bar at the bottom of the page has this button
        variant === "page" && "max-lg:hidden",
      )}
      onClick={enquire}
      data-testid={variant === "page" ? "enquire-whatsapp" : undefined}
    >
      <WhatsAppIcon className={cn("h-5 w-5", WHATSAPP_GLYPH)} />
      Enquire on WhatsApp
    </Button>
  );
  if (variant === "bar") return whatsapp;

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {whatsapp}
      <Button
        size="lg"
        variant="outline"
        className="w-full px-4 text-[#00702F]"
        onClick={add}
        data-testid="add-to-enquiry"
      >
        <Plus className="h-4 w-4" />
        {inList ? "Update enquiry list" : "Add to enquiry list"}
      </Button>
    </div>
  );
}
