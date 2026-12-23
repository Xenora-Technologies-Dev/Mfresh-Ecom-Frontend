"use client";

import { useQuery } from "@tanstack/react-query";
import { getSiteSettings } from "@/lib/api/settings";
import { DEFAULT_WHATSAPP_GREETING, DEFAULT_WHATSAPP_NUMBER } from "@/lib/whatsapp";

/** WhatsApp settings from Admin, with defaults so enquiries always work. */
export function useWhatsApp() {
  const { data } = useQuery({
    queryKey: ["site-settings"],
    queryFn: getSiteSettings,
    staleTime: 5 * 60 * 1000,
  });
  return {
    number: data?.whatsapp_number || DEFAULT_WHATSAPP_NUMBER,
    greeting: data?.whatsapp_greeting?.trim() || DEFAULT_WHATSAPP_GREETING,
    showPrices: data?.whatsapp_show_prices === true,
  };
}
