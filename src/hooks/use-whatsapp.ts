"use client";

import { useQuery } from "@tanstack/react-query";
import { getSiteSettings } from "@/lib/api/settings";
import { DEFAULT_WHATSAPP_GREETING } from "@/lib/whatsapp";

/** WhatsApp settings from Admin. `number` is null when enquiries are off. */
export function useWhatsApp() {
  const { data, isLoading } = useQuery({
    queryKey: ["site-settings"],
    queryFn: getSiteSettings,
    staleTime: 5 * 60 * 1000,
  });
  const enabled = data?.whatsapp_enabled !== false;
  return {
    isLoading,
    number: (enabled && data?.whatsapp_number) || null,
    greeting: data?.whatsapp_greeting?.trim() || DEFAULT_WHATSAPP_GREETING,
    showPrices: data?.whatsapp_show_prices === true,
  };
}
