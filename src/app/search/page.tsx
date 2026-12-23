import { redirect } from "next/navigation";

interface SearchPageProps {
  searchParams: Promise<{ q?: string | string[] }>;
}

/** Search results are the Products page, with its filters and sorting. */
export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q)?.trim();
  redirect(query ? `/products?q=${encodeURIComponent(query)}` : "/products");
}
