import { api } from "./client";

export interface SiteSettings {
  site_name?: string;
  contact_email?: string;
  contact_phone?: string;
  support_address?: string;
  promotional_message?: string;
  /** Digits with country code; blank until set in Admin, then the storefront uses its default */
  whatsapp_number?: string;
  whatsapp_greeting?: string;
  whatsapp_show_prices?: boolean;
  /** Homepage order from Admin; not set until staff change it */
  homepage_layout?: { key: string; enabled: boolean }[];
}

export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    return await api<SiteSettings>("/public/settings/site");
  } catch {
    return {};
  }
}
