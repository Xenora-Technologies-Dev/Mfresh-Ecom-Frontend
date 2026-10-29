import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  BASE_CURRENCY,
  DEFAULT_EXCHANGE_RATES,
  type SupportedCurrency,
} from "@/lib/currency";

interface CurrencyState {
  currency: SupportedCurrency;
  rates: Record<SupportedCurrency, number>;
  /** "fallback" = built-in indicative rates; the API could not be read (F32). */
  ratesSource: "fallback" | "live";
  ratesUpdatedAt: string | null;
  setCurrency: (currency: SupportedCurrency) => void;
  setRates: (
    rates: Partial<Record<SupportedCurrency, number>>,
    meta?: { source: "fallback" | "live"; updatedAt?: string | null },
  ) => void;
}

export const useCurrencyStore = create<CurrencyState>()(
  persist(
    (set) => ({
      currency: BASE_CURRENCY,
      rates: DEFAULT_EXCHANGE_RATES,
      ratesSource: "fallback",
      ratesUpdatedAt: null,
      setCurrency: (currency) => set({ currency }),
      setRates: (partial, meta) =>
        set((state) => ({
          rates: { ...state.rates, ...partial },
          ratesSource: meta?.source ?? state.ratesSource,
          ratesUpdatedAt: meta ? (meta.updatedAt ?? null) : state.ratesUpdatedAt,
        })),
    }),
    {
      name: "mfresh-currency",
      // Only the chosen currency is remembered; rates always come fresh.
      partialize: (state) => ({ currency: state.currency }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const valid = ["USD", "AED", "SGD"] as const;
        if (!valid.includes(state.currency)) {
          state.currency = BASE_CURRENCY;
        }
      },
    },
  ),
);
