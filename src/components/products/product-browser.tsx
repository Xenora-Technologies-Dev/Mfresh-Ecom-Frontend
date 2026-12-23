"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import * as Dialog from "@radix-ui/react-dialog";
import { SlidersHorizontal, X } from "lucide-react";
import { getCategories } from "@/lib/api/categories";
import { getProductFacets, getProductsPaginated } from "@/lib/api/products";
import {
  PRODUCT_ORDERS,
  productListUrl,
  readProductList,
  toProductFilters,
  type ProductListState,
  type ProductOrder,
} from "@/lib/product-list-url";
import { ProductCard } from "@/components/products/product-card";
import { ProductFiltersPanel } from "@/components/products/product-filters";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Pagination } from "@/components/shared/pagination";
import { ProductGridSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Category } from "@/types";

/** Fills complete rows of two, three and four cards */
const PAGE_SIZE = 24;
const GRID = "grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 xl:grid-cols-4";

interface ProductBrowserProps {
  /** Set on a category page */
  category?: Category;
}

/** Product list with filters, sorting and paging, all driven by the address. */
export function ProductBrowser({ category }: ProductBrowserProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const fixed = Boolean(category);
  const state: ProductListState = {
    ...readProductList(new URLSearchParams(searchParams)),
    ...(category && { categorySlug: category.slug }),
  };

  const { data: categories, isError: categoriesFailed } = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
    enabled: !fixed,
  });
  const active =
    category ?? categories?.find((c) => c.slug === state.categorySlug);
  // Wait for the category id, or the list would flash every product first
  const ready =
    fixed || !state.categorySlug || Boolean(categories) || categoriesFailed;

  const { page } = state;
  const filters = toProductFilters(state, active?.id);
  const products = useQuery({
    queryKey: ["products", filters, page],
    queryFn: () => getProductsPaginated({ ...filters, page, limit: PAGE_SIZE }),
    placeholderData: keepPreviousData,
    enabled: ready,
  });
  // Sorting does not change the counts
  const facetFilters = { ...filters, sortBy: undefined, sortOrder: undefined };
  const { data: facets } = useQuery({
    queryKey: ["product-facets", facetFilters],
    queryFn: () => getProductFacets(facetFilters),
    placeholderData: keepPreviousData,
    enabled: ready,
  });

  const go = (next: Partial<ProductListState>) => {
    const merged = { ...state, page: 1, ...next };
    const url = productListUrl(merged, fixed);
    if (url.split("?")[0] !== pathname) router.push(url);
    else router.replace(url, { scroll: false });
  };
  const goToPage = (next: number) =>
    router.push(productListUrl({ ...state, page: next }, fixed));

  const chips: { label: string; clear: Partial<ProductListState> }[] = [];
  if (state.search) {
    chips.push({ label: `\u201c${state.search}\u201d`, clear: { search: undefined } });
  }
  if (state.collection) {
    chips.push({
      label: state.collection === "new" ? "New arrivals" : "Featured",
      clear: { collection: undefined },
    });
  }
  if (!fixed && active) {
    chips.push({ label: active.name, clear: { categorySlug: undefined } });
  }
  if (state.country) chips.push({ label: state.country, clear: { country: undefined } });
  if (state.brand) chips.push({ label: state.brand, clear: { brand: undefined } });
  if (state.halal) chips.push({ label: "Halal", clear: { halal: undefined } });

  const clearAll = () =>
    router.replace(
      productListUrl({ page: 1, categorySlug: category?.slug }, fixed),
      { scroll: false },
    );

  const rows = products.data?.products ?? [];
  const total = products.data?.meta.total;
  const count =
    total === undefined ? "Loading products…" : `${total} product${total === 1 ? "" : "s"}`;
  // The number on the phone button counts panel choices only
  const panelChoices = chips.length - (state.search ? 1 : 0) - (state.collection ? 1 : 0);

  const panel = <ProductFiltersPanel state={state} facets={facets} onChange={go} />;

  return (
    <div className="grid gap-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-8">
      <aside
        aria-label="Filters"
        className="hidden max-h-[calc(100dvh-10rem)] self-start overflow-y-auto rounded-2xl border border-border bg-white p-5 lg:sticky lg:top-36 lg:block"
      >
        {facets ? panel : <div className="h-96 animate-pulse rounded-lg bg-light-gray" />}
      </aside>

      <div className="min-w-0">
        <div className="mb-4 flex flex-wrap items-center gap-2.5">
          <p className="w-full text-sm text-muted sm:w-auto sm:flex-1" aria-live="polite">
            {count}
          </p>

          <Dialog.Root open={filtersOpen} onOpenChange={setFiltersOpen}>
            <Dialog.Trigger asChild>
              <Button variant="outline" className="flex-1 px-4 sm:flex-none lg:hidden">
                <SlidersHorizontal className="h-4 w-4" />
                Filters{panelChoices > 0 ? ` (${panelChoices})` : ""}
              </Button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-[130] bg-black/50" />
              <Dialog.Content
                aria-describedby={undefined}
                className="animate-sheet-up fixed inset-x-0 bottom-0 z-[131] flex max-h-[85dvh] flex-col rounded-t-2xl bg-white shadow-2xl lg:hidden"
              >
                <div className="flex items-center justify-between border-b border-border px-5 py-3">
                  <Dialog.Title className="text-lg font-bold text-dark-gray">
                    Filters
                  </Dialog.Title>
                  <Dialog.Close
                    aria-label="Close filters"
                    className="flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-light-gray"
                  >
                    <X className="h-5 w-5" />
                  </Dialog.Close>
                </div>
                <div className="flex-1 overflow-y-auto px-5 py-4">{panel}</div>
                <div className="flex gap-3 border-t border-border px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                  <Button variant="outline" className="px-5" onClick={clearAll}>
                    Clear
                  </Button>
                  <Dialog.Close asChild>
                    <Button className="flex-1">
                      {total === undefined ? "Show products" : `Show ${count}`}
                    </Button>
                  </Dialog.Close>
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>

          <select
            aria-label="Sort products"
            value={state.order ?? ""}
            onChange={(e) =>
              go({ order: (e.target.value || undefined) as ProductOrder | undefined })
            }
            className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-white px-3 text-sm font-medium text-dark-gray sm:flex-none"
          >
            <option value="">{state.search ? "Best match" : "Newest first"}</option>
            {PRODUCT_ORDERS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        {chips.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {chips.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => go(chip.clear)}
                aria-label={`Remove filter ${chip.label}`}
                className="inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-full bg-secondary-muted px-3 text-sm font-medium text-secondary hover:bg-secondary hover:text-white"
              >
                <span className="truncate">{chip.label}</span>
                <X className="h-3.5 w-3.5 shrink-0" />
              </button>
            ))}
            {chips.length > 1 && (
              <button
                type="button"
                onClick={clearAll}
                className="px-2 py-1.5 text-sm font-semibold text-primary hover:underline"
              >
                Clear all
              </button>
            )}
          </div>
        )}

        {products.isError ? (
          <ErrorState onRetry={() => void products.refetch()} />
        ) : !products.data ? (
          <ProductGridSkeleton count={12} className={GRID} />
        ) : rows.length === 0 ? (
          <EmptyState
            title="No products found"
            message={
              chips.length
                ? "Try removing a filter or searching for something else."
                : "Products will appear here once they are added."
            }
          />
        ) : (
          <>
            <div
              className={cn(GRID, products.isPlaceholderData && "opacity-60 transition-opacity")}
            >
              {rows.map((product) => (
                <ProductCard key={product.id} product={product} animate={false} />
              ))}
            </div>
            <Pagination
              page={page}
              totalPages={products.data.meta.totalPages}
              onPageChange={goToPage}
            />
          </>
        )}
      </div>
    </div>
  );
}
