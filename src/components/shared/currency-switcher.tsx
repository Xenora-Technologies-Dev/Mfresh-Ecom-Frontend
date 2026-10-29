"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { CurrencySymbol } from "@/components/shared/currency-symbol";
import {
  CURRENCY_OPTIONS,
  type SupportedCurrency,
} from "@/lib/currency";
import { useCurrencyStore } from "@/store/currency-store";
import { cn } from "@/lib/utils";

interface CurrencySwitcherProps {
  compact?: boolean;
  className?: string;
}

const VALID_CURRENCIES = new Set<SupportedCurrency>(["USD", "AED", "SGD"]);

function normalizeCurrency(value: string): SupportedCurrency {
  const upper = value.toUpperCase() as SupportedCurrency;
  return VALID_CURRENCIES.has(upper) ? upper : "USD";
}

export function CurrencySwitcher({ compact, className }: CurrencySwitcherProps) {
  const { currency, setCurrency, ratesSource, ratesUpdatedAt } = useCurrencyStore();
  const ratesNote =
    ratesSource === "live"
      ? ratesUpdatedAt
        ? `Rates as of ${new Date(ratesUpdatedAt).toLocaleDateString(undefined, {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}. Prices are indicative.`
        : "Converted prices are indicative."
      : "Live rates unavailable; showing indicative rates.";
  const active = normalizeCurrency(currency);

  return (
    <div className={cn("shrink-0", className)}>
      <Select
        value={active}
        onValueChange={(v) => setCurrency(normalizeCurrency(v))}
      >
        <SelectTrigger
          className={cn(
            "gap-1.5 border-border/80 bg-white font-semibold text-dark-gray shadow-sm focus:ring-primary/20",
            compact ? "h-9 min-w-[84px] px-2.5 text-xs" : "h-10 min-w-[92px] px-3 text-sm",
          )}
          aria-label={`Currency: ${active}`}
        >
          <CurrencySymbol code={active} className="text-primary" />
          <span className="truncate">{active}</span>
        </SelectTrigger>
        <SelectContent align="end" className="z-[200] min-w-[200px]">
          {CURRENCY_OPTIONS.map((opt) => (
            <SelectItem key={opt.code} value={opt.code} className="cursor-pointer">
              <span className="flex items-center gap-2">
                <CurrencySymbol code={opt.code} className="w-5 text-primary" />
                <span className="font-semibold">{opt.code}</span>
                <span className="text-muted">— {opt.label}</span>
              </span>
            </SelectItem>
          ))}
          <div
            className="border-t border-border px-2 py-1.5 text-[11px] text-muted"
            data-testid="rates-note"
          >
            {ratesNote}
          </div>
        </SelectContent>
      </Select>
    </div>
  );
}
