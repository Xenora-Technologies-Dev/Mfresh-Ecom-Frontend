import { api, ApiError, type ListParams, type PaginatedResponse, qs } from "./client";
import { mapProduct } from "./mappers";
import type { Product, ProductFacets, ProductFilters } from "@/types";

function toQuery(filters: ProductFilters & { page?: number; limit?: number } = {}): ListParams {
  return {
    page: filters.page ?? 1,
    limit: filters.limit ?? 100,
    search: filters.search,
    categoryId: filters.category,
    supplierId: filters.supplier,
    country: filters.country,
    isActive: true,
    popular: filters.popular,
    featured: filters.featured,
    isNew: filters.isNew,
    brand: filters.brand,
    halal: filters.halal,
    sortBy: filters.sortBy,
    sortOrder: filters.sortOrder,
  };
}

export async function getProducts(filters: ProductFilters = {}): Promise<Product[]> {
  const res = await api<PaginatedResponse<Record<string, unknown>>>(
    `/products${qs(toQuery(filters))}`,
  );
  return res.data.map(mapProduct);
}

export async function getProductsPaginated(
  filters: ProductFilters & { page?: number; limit?: number } = {},
) {
  const res = await api<PaginatedResponse<Record<string, unknown>>>(
    `/products${qs(toQuery(filters))}`,
  );
  return {
    products: res.data.map(mapProduct),
    meta: res.meta,
  };
}

/**
 * Returns null only when the API says the product does not exist (404).
 * Network errors, timeouts and 5xx are rethrown so the page shows an error
 * state (HTTP 500) instead of a misleading "Product Not Found" (journey F14).
 */
export async function getProductBySlug(slug: string): Promise<Product | null> {
  try {
    const raw = await api<Record<string, unknown>>(
      `/products/slug/${encodeURIComponent(slug)}`,
    );
    return mapProduct(raw);
  } catch (err) {
    if (err instanceof ApiError && err.isNotFound) return null;
    throw err;
  }
}

/** Filter choices with product counts for the current filters. */
export async function getProductFacets(
  filters: ProductFilters = {},
): Promise<ProductFacets> {
  return api<ProductFacets>(
    `/products/facets${qs({
      search: filters.search,
      categoryId: filters.category,
      country: filters.country,
      brand: filters.brand,
      halal: filters.halal,
      featured: filters.featured,
      isNew: filters.isNew,
    })}`,
  );
}

export async function getPopularProducts(): Promise<Product[]> {
  return getProducts({ popular: true, limit: 8 });
}

export async function getNewArrivals(): Promise<Product[]> {
  return getProducts({ isNew: true, limit: 10 });
}

export async function getFeaturedProducts(): Promise<Product[]> {
  return getProducts({ featured: true, limit: 10 });
}

export async function getRelatedProducts(
  productId: string,
  categoryId: string,
): Promise<Product[]> {
  try {
    const res = await api<PaginatedResponse<Record<string, unknown>>>(
      `/products${qs({ categoryId, limit: 6, isActive: true })}`,
    );
    return res.data
      .filter((p) => p.id !== productId)
      .map(mapProduct)
      .slice(0, 5);
  } catch {
    return [];
  }
}

export async function getPriceRange(): Promise<{ min: number; max: number }> {
  return { min: 0, max: 0 };
}

export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  if (!ids.length) return [];
  const res = await api<PaginatedResponse<Record<string, unknown>>>(
    `/products${qs({ ids: ids.join(","), limit: Math.max(ids.length, 1) })}`,
  );
  const byId = new Map(res.data.map((p) => [p.id as string, mapProduct(p)]));
  return ids.map((id) => byId.get(id)).filter((p): p is Product => !!p);
}
