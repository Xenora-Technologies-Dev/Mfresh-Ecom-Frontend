"use client";

import { useSearchParams } from "next/navigation";
import { ProductBrowser } from "@/components/products/product-browser";
import { CategoryBreadcrumbs } from "@/components/shared/category-breadcrumbs";
import { readProductList } from "@/lib/product-list-url";

export default function ProductsPageContent() {
  const { search, collection } = readProductList(
    new URLSearchParams(useSearchParams()),
  );
  const title = search
    ? `Results for \u201c${search}\u201d`
    : collection === "new"
      ? "New arrivals"
      : collection === "featured"
        ? "Featured products"
        : "All products";

  return (
    <section className="py-6 sm:py-10">
      <div className="container-main">
        <CategoryBreadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Products" }]}
          className="mb-3"
        />
        <h1 className="mb-5 break-words text-2xl font-bold text-dark-gray sm:mb-6 sm:text-3xl">
          {title}
        </h1>
        <ProductBrowser />
      </div>
    </section>
  );
}
