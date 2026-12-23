"use client";

import { usePathname } from "next/navigation";
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon";
import { useWhatsApp } from "@/hooks/use-whatsapp";
import { whatsappLink } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

export function WhatsAppFloat() {
  const { number } = useWhatsApp();
  // Product pages have an enquiry bar at the bottom on phones
  const aboveBar = usePathname().startsWith("/products/");

  if (!number) return null;

  return (
    <a
      href={whatsappLink(number)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className={cn(
        "fixed right-6 z-[90] flex h-14 w-14 items-center justify-center rounded-full bg-[#128C7E] text-white shadow-lg transition-transform hover:scale-105",
        aboveBar ? "bottom-24 lg:bottom-6" : "bottom-6",
      )}
    >
      <WhatsAppIcon className="h-7 w-7" />
    </a>
  );
}
