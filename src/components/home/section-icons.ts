import {
  BadgeCheck,
  Globe,
  Headset,
  Lock,
  ShieldCheck,
  TrendingDown,
  Truck,
  type LucideIcon,
} from "lucide-react";

/** Icons staff can pick for homepage points (Admin: section-texts-dialog.tsx) */
const ICONS: Record<string, LucideIcon> = {
  BadgeCheck,
  Globe,
  Headset,
  Lock,
  ShieldCheck,
  TrendingDown,
  Truck,
};

export function sectionIcon(name?: string): LucideIcon {
  return ICONS[name ?? ""] ?? ShieldCheck;
}
