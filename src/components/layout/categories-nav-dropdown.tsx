"use client";

import Link from "next/link";
import { ChevronDown, LayoutGrid } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getBrowseCategories } from "@/lib/api/categories";
import { NavMenu } from "@/components/layout/nav-menu";
import { cn } from "@/lib/utils";

export function CategoriesNavDropdown() {
  const { data: categories = [] } = useQuery({
    queryKey: ["browse-categories"],
    queryFn: getBrowseCategories,
    staleTime: 10 * 60 * 1000,
  });

  return (
    <NavMenu
      panelClassName="w-[min(90vw,640px)] p-3"
      trigger={(open) => (
        <>
          <LayoutGrid className="h-4 w-4" />
          Categories
          <ChevronDown
            className={cn("h-4 w-4 transition-transform", open && "rotate-180")}
          />
        </>
      )}
      triggerClassName="rounded-lg bg-primary px-3.5 text-white hover:bg-primary-dark"
    >
      <div className="grid gap-0.5 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/categories/${cat.slug}`}
            className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium text-dark-gray hover:bg-primary-muted hover:text-primary"
          >
            {cat.name}
            <span className="text-xs font-normal tabular-nums text-muted">
              {cat.productCount}
            </span>
          </Link>
        ))}
      </div>
      <Link
        href="/categories"
        className="mt-2 block border-t border-border px-3 pb-1 pt-3 text-sm font-semibold text-primary hover:underline"
      >
        View all categories
      </Link>
    </NavMenu>
  );
}
