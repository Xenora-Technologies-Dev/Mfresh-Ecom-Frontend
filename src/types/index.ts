export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  productCount: number;
}

/** @deprecated Subcategories were removed from the API; kept so leftover UI can typecheck until deleted. */
export interface SubCategory {
  id: string;
  name: string;
  slug: string;
  image?: string;
  categoryId?: string;
  productCount?: number;
}

export interface Supplier {
  id: string;
  name: string;
  slug: string;
  logo: string;
  country: string;
  description: string;
  productCount: number;
  rating: number;
  verified: boolean;
  specialties: string[];
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  /** Listing / card image (display image), or empty when coming soon */
  image: string;
  /** True when no display image is set */
  comingSoon?: boolean;
  /** Display image URL (large view primary) */
  displayImage?: string;
  /** Additional gallery images */
  additionalImages?: string[];
  /** @deprecated use displayImage + additionalImages */
  images: string[];
  /** @deprecated use displayImage */
  mainImage?: string;
  /** @deprecated use additionalImages */
  subImages?: string[];
  minPrice: number;
  maxPrice: number;
  /** @deprecated use minPrice */
  price: number;
  currency: string;
  moq: number;
  unit: string;
  /** @deprecated use unit */
  moqUnit: string;
  country: string;
  categoryId: string;
  categoryName: string;
  categorySlug?: string;
  supplierId?: string;
  supplierName?: string;
  featured?: boolean;
  popular?: boolean;
  isNew?: boolean;
  isActive?: boolean;
  soldOut?: boolean;
  specifications?: Record<string, string>;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  image: string;
  /** Optional portrait / mobile crop — falls back to `image` */
  mobileImage?: string;
  accent: "navy" | "red" | "green" | "orange";
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  company: string;
  content: string;
  avatar: string;
  rating: number;
}

export interface Country {
  id: string;
  name: string;
  code: string;
  flag: string;
  supplierCount: number;
}

export interface SearchResult {
  products: Product[];
  categories: Category[];
  suppliers: Supplier[];
  total: number;
}

export interface ProductFilters {
  category?: string;
  country?: string;
  supplier?: string;
  search?: string;
  popular?: boolean;
  featured?: boolean;
  isNew?: boolean;
  brand?: string;
  halal?: boolean;
  sortBy?: "name" | "minPrice" | "createdAt" | "relevance";
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export interface ProductFacets {
  total: number;
  categories: { id: string; name: string; slug: string; count: number }[];
  countries: { name: string; count: number }[];
  brands: { name: string; count: number }[];
  halal: number;
}

export interface FAQ {
  id: string;
  question: string;
  answer: string;
  category: string;
}
