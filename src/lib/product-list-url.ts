import type { ProductFilters } from "@/types";

/** Everything a product list needs, kept in the address so links can be shared. */
export interface ProductListState {
  categorySlug?: string;
  country?: string;
  brand?: string;
  halal?: boolean;
  search?: string;
  collection?: "new" | "featured";
  order?: ProductOrder;
  page: number;
}

export const PRODUCT_ORDERS = [
  { value: "name", label: "Name: A to Z" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
] as const;

export type ProductOrder = (typeof PRODUCT_ORDERS)[number]["value"];

export function readProductList(params: URLSearchParams): ProductListState {
  const sort = params.get("sort");
  const order = PRODUCT_ORDERS.find((o) => o.value === params.get("order"));
  const page = Number(params.get("page"));
  return {
    categorySlug: params.get("category") || undefined,
    country: params.get("country") || undefined,
    brand: params.get("brand") || undefined,
    halal: params.get("halal") === "1" || undefined,
    search: params.get("q")?.trim() || undefined,
    collection: sort === "new" || sort === "featured" ? sort : undefined,
    order: order?.value,
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

/**
 * @param fixedCategory set on a category page, where the category is the path
 */
export function productListUrl(
  state: ProductListState,
  fixedCategory = false,
): string {
  const params = new URLSearchParams();
  if (state.categorySlug && !fixedCategory) params.set("category", state.categorySlug);
  if (state.search) params.set("q", state.search);
  if (state.collection) params.set("sort", state.collection);
  if (state.country) params.set("country", state.country);
  if (state.brand) params.set("brand", state.brand);
  if (state.halal) params.set("halal", "1");
  if (state.order) params.set("order", state.order);
  if (state.page > 1) params.set("page", String(state.page));
  const path =
    fixedCategory && state.categorySlug
      ? `/categories/${state.categorySlug}`
      : "/products";
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

export function toProductFilters(
  state: ProductListState,
  categoryId?: string,
): ProductFilters {
  const sort: Pick<ProductFilters, "sortBy" | "sortOrder"> =
    state.order === "name"
      ? { sortBy: "name", sortOrder: "asc" }
      : state.order === "price-asc"
        ? { sortBy: "minPrice", sortOrder: "asc" }
        : state.order === "price-desc"
          ? { sortBy: "minPrice", sortOrder: "desc" }
          : state.search
            ? { sortBy: "relevance" }
            : {};
  return {
    category: categoryId,
    country: state.country,
    brand: state.brand,
    halal: state.halal,
    search: state.search,
    isNew: state.collection === "new" || undefined,
    featured: state.collection === "featured" || undefined,
    ...sort,
  };
}
