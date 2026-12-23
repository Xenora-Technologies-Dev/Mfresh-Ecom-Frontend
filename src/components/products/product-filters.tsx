"use client";

import { useId, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { CountryFlagIcon } from "@/components/shared/country-flag-icon";
import type { ProductListState } from "@/lib/product-list-url";
import type { ProductFacets } from "@/types";
import { cn } from "@/lib/utils";

/** Choices shown before "Show all" */
const VISIBLE = 8;
/** Buyers think in categories, so show them all unless there are very many */
const VISIBLE_CATEGORIES = 20;

interface Option {
  value: string;
  label: string;
  count: number;
  icon?: React.ReactNode;
}

function FilterGroup({
  title,
  options,
  selected,
  visibleCount = VISIBLE,
  onSelect,
}: {
  title: string;
  options: Option[];
  selected?: string;
  visibleCount?: number;
  onSelect: (value?: string) => void;
}) {
  const [open, setOpen] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const id = useId();

  if (!options.length) return null;

  const isSelected = (o: Option) =>
    o.value.toLowerCase() === selected?.toLowerCase();
  const visible = showAll
    ? options
    : options.filter((o, i) => i < visibleCount || isSelected(o));

  return (
    <div className="border-t border-border py-4 first:border-t-0 first:pt-0">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className="flex w-full items-center justify-between text-sm font-bold text-dark-gray"
        >
          {title}
          <ChevronDown
            className={cn("h-4 w-4 transition-transform", open && "rotate-180")}
          />
        </button>
      </h3>
      <div id={id} hidden={!open} className="mt-2">
        <ul className="space-y-0.5">
          {visible.map((o) => (
            <li key={o.value}>
              <button
                type="button"
                aria-pressed={isSelected(o)}
                onClick={() => onSelect(isSelected(o) ? undefined : o.value)}
                className={cn(
                  "flex min-h-10 w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors lg:min-h-9",
                  isSelected(o)
                    ? "bg-primary-muted font-semibold text-primary"
                    : "text-dark-gray hover:bg-light-gray",
                )}
              >
                {o.icon}
                <span className="min-w-0 flex-1 break-words">{o.label}</span>
                {isSelected(o) && <Check className="h-4 w-4 shrink-0" />}
                <span
                  className={cn(
                    "text-xs font-normal tabular-nums",
                    !isSelected(o) && "text-muted",
                  )}
                >
                  {o.count}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {options.length > visibleCount && (
          <button
            type="button"
            onClick={() => setShowAll(!showAll)}
            className="mt-1 px-2 py-1.5 text-sm font-semibold text-primary hover:underline"
          >
            {showAll ? "Show fewer" : `Show all ${options.length}`}
          </button>
        )}
      </div>
    </div>
  );
}

interface ProductFiltersPanelProps {
  state: ProductListState;
  facets?: ProductFacets;
  onChange: (next: Partial<ProductListState>) => void;
}

export function ProductFiltersPanel({
  state,
  facets,
  onChange,
}: ProductFiltersPanelProps) {
  if (!facets) return null;

  // A brand choice only helps when there is more than one brand
  const showBrands = facets.brands.length > 1 || Boolean(state.brand);

  return (
    <div>
      {(facets.halal > 0 || state.halal) && (
        <label className="flex cursor-pointer items-center gap-2.5 pb-4 text-sm font-bold text-dark-gray">
          <input
            type="checkbox"
            checked={Boolean(state.halal)}
            onChange={(e) => onChange({ halal: e.target.checked || undefined })}
            className="h-5 w-5 accent-primary"
          />
          <span className="flex-1">Halal only</span>
          <span className="pr-2 text-xs font-normal tabular-nums text-muted">
            {facets.halal}
          </span>
        </label>
      )}
      <FilterGroup
        title="Category"
        visibleCount={VISIBLE_CATEGORIES}
        selected={state.categorySlug}
        onSelect={(categorySlug) => onChange({ categorySlug })}
        options={facets.categories.map((c) => ({
          value: c.slug,
          label: c.name,
          count: c.count,
        }))}
      />
      <FilterGroup
        title="Country of origin"
        selected={state.country}
        onSelect={(country) => onChange({ country })}
        options={facets.countries.map((c) => ({
          value: c.name,
          label: c.name,
          count: c.count,
          icon: <CountryFlagIcon country={c.name} size={18} />,
        }))}
      />
      {showBrands && (
        <FilterGroup
          title="Brand"
          selected={state.brand}
          onSelect={(brand) => onChange({ brand })}
          options={facets.brands.map((b) => ({
            value: b.name,
            label: b.name,
            count: b.count,
          }))}
        />
      )}
    </div>
  );
}
