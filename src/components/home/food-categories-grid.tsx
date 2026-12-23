"use client";

import { useQuery } from "@tanstack/react-query";
import { getBrowseCategories } from "@/lib/api/categories";
import { CategoryImageCard } from "@/components/categories/category-image-card";
import { AnimatedSection } from "@/components/shared/animated-section";
import { SectionHeader } from "@/components/shared/section-header";
import { Skeleton } from "@/components/shared/skeletons";

const GRID =
  "grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4 lg:grid-cols-6";
/** Two full rows on a computer, four on a phone */
const SHOWN = 12;

export function FoodCategoriesGrid() {
  const { data: categories = [], isLoading } = useQuery({
    queryKey: ["browse-categories"],
    queryFn: getBrowseCategories,
    staleTime: 10 * 60 * 1000,
  });

  if (!isLoading && categories.length === 0) return null;

  // Largest first, so the tiles a buyer sees are the ones with most to offer
  const shown = [...categories]
    .sort((a, b) => b.productCount - a.productCount)
    .slice(0, SHOWN);

  return (
    <AnimatedSection className="border-b border-border bg-surface py-10 sm:py-14">
      <div className="container-main">
        <SectionHeader
          title="Shop by category"
          href="/categories"
          linkText="View all categories"
        />
        <div className={GRID}>
          {isLoading
            ? Array.from({ length: SHOWN }).map((_, i) => (
                <Skeleton key={i} className="aspect-square rounded-xl" />
              ))
            : shown.map((cat) => (
                <CategoryImageCard key={cat.id} category={cat} animate={false} />
              ))}
        </div>
      </div>
    </AnimatedSection>
  );
}
