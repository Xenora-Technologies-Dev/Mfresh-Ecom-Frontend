"use client";

import { usePathname } from "next/navigation";
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon";
import { useWhatsApp } from "@/hooks/use-whatsapp";
import { whatsappLink } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

export function WhatsAppFloat() {
  const { number } = useWhatsApp();
  // On phones it would cover the products' own WhatsApp buttons
  const onProducts = usePathname().startsWith("/products");

  return (
    <a
      href={whatsappLink(number)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className={cn(
        "fixed bottom-6 right-6 z-[90] flex h-14 w-14 items-center justify-center rounded-full bg-[#075E54] text-[#25D366] shadow-[0_4px_0_#03352F,0_10px_20px_-6px_rgba(0,0,0,0.45)] transition-all hover:bg-[#086B60] active:translate-y-[3px] active:shadow-[0_1px_0_#03352F]",
        onProducts && "max-lg:hidden",
      )}
    >
      <WhatsAppIcon className="h-7 w-7" />
    </a>
  );
}
