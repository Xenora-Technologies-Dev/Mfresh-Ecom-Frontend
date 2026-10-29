"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useCurrencyStore } from "@/store/currency-store";

type RatesResult = { aed?: number; sgd?: number; updatedAt?: string | null; ok: boolean };

async function fetchExchangeRates(): Promise<RatesResult> {
  const base = process.env.NEXT_PUBLIC_API_URL;
  if (!base) return { ok: false };
  try {
    const res = await fetch(`${base}/public/settings/rates`, {
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as {
      aed?: number | null;
      sgd?: number | null;
      updatedAt?: string | null;
    };
    return {
      ok: true,
      aed: data.aed != null ? Number(data.aed) : undefined,
      sgd: data.sgd != null ? Number(data.sgd) : undefined,
      updatedAt: data.updatedAt ?? null,
    };
  } catch {
    return { ok: false };
  }
}

export function CurrencyRatesProvider({ children }: { children: React.ReactNode }) {
  const setRates = useCurrencyStore((s) => s.setRates);

  const { data } = useQuery({
    queryKey: ["exchange-rates"],
    queryFn: fetchExchangeRates,
    staleTime: 1000 * 60 * 30,
  });

  useEffect(() => {
    if (!data) return;
    const partial: { AED?: number; SGD?: number } = {};
    if (data.aed && !Number.isNaN(data.aed)) partial.AED = data.aed;
    if (data.sgd && !Number.isNaN(data.sgd)) partial.SGD = data.sgd;
    const live = data.ok && Object.keys(partial).length > 0;
    setRates(partial, { source: live ? "live" : "fallback", updatedAt: data.updatedAt ?? null });
  }, [data, setRates]);

  return <>{children}</>;
}
