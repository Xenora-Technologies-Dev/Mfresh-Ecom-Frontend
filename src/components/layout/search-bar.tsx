"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { Suspense, useEffect, useId, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { RotatingSearchPlaceholder } from "@/components/layout/rotating-search-placeholder";
import { useDebounce } from "@/hooks/use-debounce";
import { globalSearch } from "@/lib/api/search";
import { cn } from "@/lib/utils";

export { Logo } from "@/components/shared/logo";

const MIN_CHARS = 2;
const MAX_CATEGORIES = 3;
const MAX_PRODUCTS = 6;

interface Suggestion {
  key: string;
  label: string;
  detail?: string;
  image?: string;
  href: string;
}

interface SearchBarProps {
  className?: string;
  defaultValue?: string;
}

export function SearchBar({ className, defaultValue = "" }: SearchBarProps) {
  const router = useRouter();
  const listId = useId();
  const boxRef = useRef<HTMLFormElement>(null);
  const [query, setQuery] = useState(defaultValue);
  const [focused, setFocused] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const term = useDebounce(query.trim(), 250);
  const { data, isFetching } = useQuery({
    queryKey: ["search-suggestions", term],
    queryFn: () => globalSearch(term),
    enabled: open && term.length >= MIN_CHARS,
    staleTime: 60 * 1000,
  });

  const allHref = `/products?q=${encodeURIComponent(query.trim())}`;
  const suggestions: Suggestion[] =
    data && query.trim().length >= MIN_CHARS
      ? [
          ...data.categories
            .filter((c) => c.productCount > 0)
            .slice(0, MAX_CATEGORIES)
            .map((c) => ({
              key: `c-${c.id}`,
              label: c.name,
              detail: `Category, ${c.productCount} product${c.productCount === 1 ? "" : "s"}`,
              href: `/categories/${c.slug}`,
            })),
          ...data.products.slice(0, MAX_PRODUCTS).map((p) => ({
            key: `p-${p.id}`,
            label: p.name,
            detail: p.categoryName,
            image: p.image,
            href: `/products/${p.slug}`,
          })),
          ...(data.products.length
            ? [{ key: "all", label: `See all results for \u201c${query.trim()}\u201d`, href: allHref }]
            : []),
        ]
      : [];
  const nothingFound = Boolean(data) && !isFetching && !suggestions.length;
  const showList =
    open && query.trim().length >= MIN_CHARS && (suggestions.length > 0 || nothingFound);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const goTo = (href: string) => {
    setOpen(false);
    setActiveIndex(-1);
    (document.activeElement as HTMLElement | null)?.blur();
    router.push(href);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const picked = showList ? suggestions[activeIndex] : undefined;
    if (picked) goTo(picked.href);
    else goTo(query.trim() ? allHref : "/products");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!showList || !suggestions.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      // -1 is the text box itself
      const size = suggestions.length + 1;
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((i) => ((i + 1 + step + size) % size) - 1);
    }
  };

  return (
    <form
      ref={boxRef}
      role="search"
      onSubmit={handleSubmit}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
      className={cn("relative w-full", className)}
    >
      <Input
        type="search"
        role="combobox"
        aria-label="Search products"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          showList && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined
        }
        autoComplete="off"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActiveIndex(-1);
          setOpen(true);
        }}
        onFocus={() => {
          setFocused(true);
          setOpen(true);
        }}
        onKeyDown={handleKeyDown}
        className="h-12 rounded-full border border-border bg-white pl-5 pr-14 text-base text-dark-gray shadow-sm focus-visible:border-primary/40 focus-visible:ring-2 focus-visible:ring-primary/20"
      />
      {!query && !focused && <RotatingSearchPlaceholder visible />}
      <button
        type="submit"
        aria-label="Search"
        className="absolute right-1 top-1 flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-primary-dark"
      >
        <Search className="h-5 w-5" />
      </button>

      {showList && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 max-h-[min(26rem,60dvh)] overflow-y-auto rounded-2xl border border-border bg-white p-1.5 text-left shadow-xl">
          {nothingFound && (
            <p className="px-3 py-3 text-sm text-muted">
              Nothing found for &ldquo;{query.trim()}&rdquo;.
            </p>
          )}
          <ul id={listId} role="listbox" aria-label="Suggestions">
            {suggestions.map((s, i) => (
              <li
                key={s.key}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === activeIndex}
                onPointerMove={() => setActiveIndex(i)}
                onClick={() => goTo(s.href)}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 py-1.5",
                  i === activeIndex && "bg-light-gray",
                )}
              >
                {s.key.startsWith("p-") && (
                  <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-light-gray">
                    {s.image ? (
                      <Image src={s.image} alt="" fill sizes="40px" className="object-cover" />
                    ) : null}
                  </span>
                )}
                <span className="min-w-0">
                  <span
                    className={cn(
                      "block truncate text-sm font-semibold",
                      s.key === "all" ? "text-primary" : "text-dark-gray",
                    )}
                  >
                    {s.label}
                  </span>
                  {s.detail && (
                    <span className="block truncate text-xs text-muted">{s.detail}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </form>
  );
}

function SearchBarFromUrl({ className }: { className?: string }) {
  const q = useSearchParams().get("q") ?? "";
  return <SearchBar key={q} defaultValue={q} className={className} />;
}

/** Shows the current search on the Products page. */
export function HeaderSearchBar({ className }: { className?: string }) {
  return (
    <Suspense fallback={<SearchBar className={className} />}>
      <SearchBarFromUrl className={className} />
    </Suspense>
  );
}
