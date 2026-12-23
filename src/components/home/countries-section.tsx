"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { getProductFacets } from "@/lib/api/products";
import { CountryFlagIcon } from "@/components/shared/country-flag-icon";
import { AnimatedSection } from "@/components/shared/animated-section";
import { SectionHeader } from "@/components/shared/section-header";
import { Button } from "@/components/ui/button";

/** Three rows of four on a computer */
const SHOWN = 12;

/** Countries that products actually come from, each linking to its products. */
export function CountriesSection() {
  const [showAll, setShowAll] = useState(false);
  const { data: facets } = useQuery({
    queryKey: ["product-facets", {}],
    queryFn: () => getProductFacets(),
    staleTime: 10 * 60 * 1000,
  });
  const countries = facets?.countries ?? [];

  if (!countries.length) return null;

  return (
    <AnimatedSection className="fresh-section-alt py-10 sm:py-14">
      <div className="container-main">
        <SectionHeader
          title="Shop by country of origin"
          subtitle="Choose a country to see what we source there"
        />
        <ul className="grid gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-4">
          {(showAll ? countries : countries.slice(0, SHOWN)).map((c) => (
            <li key={c.name}>
              <Link
                href={`/products?country=${encodeURIComponent(c.name)}`}
                className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-white px-4 transition-colors hover:border-primary"
              >
                <CountryFlagIcon country={c.name} size={30} />
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-dark-gray">
                  {c.name}
                </span>
                <span className="text-sm tabular-nums text-muted">
                  {c.count}
                  <span className="sr-only"> products</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {countries.length > SHOWN && (
          <div className="mt-6 text-center">
            <Button variant="outline" onClick={() => setShowAll(!showAll)}>
              {showAll ? "Show fewer" : "Show all countries"}
            </Button>
          </div>
        )}
      </div>
    </AnimatedSection>
  );
}
