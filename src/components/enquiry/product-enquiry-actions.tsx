"use client";

import Link from "next/link";
import { ClipboardList, Mail, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon";
import { useWhatsApp } from "@/hooks/use-whatsapp";
import { parseProductSpecs } from "@/lib/product-specs";
import { cn } from "@/lib/utils";
import { useCartStore, type CartItem } from "@/store/cart-store";
import type { Product } from "@/types";

/** WhatsApp's dark green; white text on it has 7.7:1 contrast. */
export const WHATSAPP_BUTTON =
  "bg-[#075E54] text-white shadow-none hover:bg-[#054C44] hover:shadow-none";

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
  /** "card": compact row; "page": full-width buttons; "bar": WhatsApp only */
  variant?: "card" | "page" | "bar";
  className?: string;
}

export function ProductEnquiryActions({
  product,
  quantity,
  variant = "card",
  className,
}: ProductEnquiryActionsProps) {
  const { number, isLoading } = useWhatsApp();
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

  // Enquiries are switched off or no number is set in Admin
  if (!number && !isLoading) {
    return (
      <div className={className}>
        <Button
          asChild
          variant="outline"
          size={variant === "card" ? "sm" : "lg"}
          className="w-full"
        >
          <Link href="/contact">
            <Mail className="h-4 w-4" />
            Contact us
          </Link>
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
      <div className={cn("flex gap-1.5", className)}>
        <Button
          size="sm"
          variant="outline"
          className="h-10 min-w-0 flex-1 gap-1 px-2 text-[#00702F] sm:text-sm"
          onClick={inList ? openDrawer : add}
          aria-label={
            inList
              ? `${product.name} is in your enquiry list. View list`
              : `Add ${product.name} to enquiry list`
          }
          data-testid="add-to-enquiry"
        >
          {inList ? (
            <ClipboardList className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <Plus className="h-3.5 w-3.5 shrink-0" />
          )}
          <span className="truncate">{inList ? "In your list" : "Add to list"}</span>
        </Button>
        <Button
          size="sm"
          className={cn("h-10 w-10 shrink-0 px-0", WHATSAPP_BUTTON)}
          onClick={enquire}
          aria-label={`Enquire about ${product.name} on WhatsApp`}
          title="Enquire on WhatsApp"
        >
          <WhatsAppIcon className="h-5 w-5" />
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
      <WhatsAppIcon className="h-5 w-5" />
      Enquire on WhatsApp
    </Button>
  );
  if (variant === "bar") return whatsapp;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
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
