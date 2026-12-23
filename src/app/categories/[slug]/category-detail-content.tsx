"use client";

import { Suspense } from "react";
import { useQuery } from "@tanstack/react-query";
import { notFound } from "next/navigation";
import { getCategoryBySlug } from "@/lib/api/categories";
import { ProductBrowser } from "@/components/products/product-browser";
import { CategoryBreadcrumbs } from "@/components/shared/category-breadcrumbs";
import { PageLoader } from "@/components/shared/page-loader";

interface CategoryDetailContentProps {
  slug: string;
}

export function CategoryDetailContent({ slug }: CategoryDetailContentProps) {
  const { data: category, isLoading, isError } = useQuery({
    queryKey: ["category", slug],
    queryFn: () => getCategoryBySlug(slug),
  });

  if (isLoading) return <PageLoader />;

  if (isError || !category) {
    notFound();
  }

  return (
    <section className="py-6 sm:py-10">
      <div className="container-main">
        <CategoryBreadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Categories", href: "/categories" },
            { label: category.name },
          ]}
          className="mb-3"
        />
        <div className="mb-5 sm:mb-6">
          <h1 className="text-2xl font-bold text-dark-gray sm:text-3xl">
            {category.name}
          </h1>
          {category.description && (
            <p className="mt-2 max-w-2xl text-muted">{category.description}</p>
          )}
        </div>
        <Suspense fallback={<PageLoader />}>
          <ProductBrowser category={category} />
        </Suspense>
      </div>
    </section>
  );
}
