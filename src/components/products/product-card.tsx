"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, Package } from "lucide-react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { PriceDisplay } from "@/components/shared/price-display";
import { CountryFlags } from "@/components/shared/country-flags";
import { PriceTermBadge } from "@/components/shared/price-term-badge";
import { ProductEnquiryActions } from "@/components/enquiry/product-enquiry-actions";
import { ProductComingSoonImage } from "@/components/products/product-coming-soon-image";
import { useFavoritesStore } from "@/store/favorites-store";
import type { Product } from "@/types";
import { isHalal, parseProductSpecs } from "@/lib/product-specs";
import { PRICE_UNIT } from "@/lib/price-basis";
import { tiltHandlers } from "@/lib/tilt";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  product: Product;
  index?: number;
  className?: string;
  /** Entrance animation — disable inside carousels so slides don't re-init */
  animate?: boolean;
}

export function ProductCard({
  product,
  index = 0,
  className,
  animate = true,
}: ProductCardProps) {
  const { toggleFavorite, isFavorite } = useFavoritesStore();
  const favorited = isFavorite(product.id);

  const body = (
    <div
      {...tiltHandlers}
      className="relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-sm transition-all duration-300 ease-out group-hover:-translate-y-0.5 group-hover:border-primary-light/25 group-hover:shadow-lg group-hover:shadow-primary/10"
    >
      <Link href={`/products/${product.slug}`} className="flex flex-1 flex-col">
        <div className="relative aspect-square w-full shrink-0 overflow-hidden bg-primary-muted/40">
          {product.comingSoon || !product.image ? (
            <ProductComingSoonImage
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            />
          ) : (
            <Image
              src={product.image}
              alt={product.name}
              fill
              className={cn(
                "object-cover transition-transform duration-500 group-hover:scale-105",
                (product.soldOut || product.isActive === false) && "opacity-60",
              )}
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            />
          )}
          <div className="absolute left-2 right-12 top-2 flex flex-wrap gap-1">
            {product.isNew && <Badge variant="new">New</Badge>}
            {product.featured && <Badge variant="featured">Featured</Badge>}
            {product.soldOut && <Badge variant="soldOut">Sold out</Badge>}
            {product.isActive === false && (
              <Badge variant="soldOut">Unavailable</Badge>
            )}
          </div>
          {isHalal(parseProductSpecs(product.specifications)) && (
            <Badge variant="halal" className="absolute bottom-2 left-2">
              Halal
            </Badge>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              toggleFavorite(product.id);
            }}
            className={cn(
              "absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm backdrop-blur-sm transition-all hover:scale-110",
              favorited && "text-red-500",
            )}
            aria-label={favorited ? "Remove from favorites" : "Add to favorites"}
          >
            <Heart
              className={cn("h-5 w-5", favorited && "fill-current")}
            />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-1 p-2.5 sm:p-3">
          <p className="truncate text-xs font-medium text-muted">
            {product.categoryName || "\u00a0"}
          </p>

          {product.country ? (
            <CountryFlags
              countries={product.country}
              variant="compact"
              size={16}
              className="text-xs text-muted"
            />
          ) : null}

          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-dark-gray transition-colors group-hover:text-primary sm:text-base">
            {product.name}
          </h3>

          <div className="mt-auto min-w-0 pt-1">
            <p className="flex flex-wrap items-baseline gap-x-0.5 text-base font-bold leading-snug text-primary sm:text-lg">
              <PriceTermBadge className="mr-1 self-center" />
              {product.minPrice === product.maxPrice ? (
                <>
                  <PriceDisplay
                    price={product.minPrice}
                    storedCurrency={product.currency}
                  />
                  <span className="text-xs font-medium text-muted sm:text-sm">
                    /{PRICE_UNIT}
                  </span>
                </>
              ) : (
                <>
                  <PriceDisplay
                    price={product.minPrice}
                    storedCurrency={product.currency}
                  />
                  <span className="mx-0.5 text-xs font-normal text-muted sm:text-sm">
                    –
                  </span>
                  <span className="whitespace-nowrap">
                    <PriceDisplay
                      price={product.maxPrice}
                      storedCurrency={product.currency}
                    />
                    <span className="text-xs font-medium text-muted sm:text-sm">
                      /{PRICE_UNIT}
                    </span>
                  </span>
                </>
              )}
            </p>
            <p className="mt-1 flex items-center gap-1 text-xs text-muted sm:text-sm">
              <Package className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                Min. order {product.moq} {product.unit}
              </span>
            </p>
          </div>
        </div>
      </Link>
      <ProductEnquiryActions product={product} className="p-2.5 pt-0 sm:p-3 sm:pt-0" />
    </div>
  );

  if (!animate) {
    return <article className={cn("group h-full", className)}>{body}</article>;
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      className={cn("group h-full", className)}
    >
      {body}
    </motion.article>
  );
}
