"use client";

import { useMemo, useState } from "react";
import { ProductImageGallery } from "@/components/products/product-image-gallery";
import { ProductFavoriteButton } from "@/components/products/product-favorite-button";
import { ProductShareButton } from "@/components/products/product-share-button";
import { ProductPriceBlock } from "@/components/products/product-price-block";
import { ProductEnquiryActions } from "@/components/enquiry/product-enquiry-actions";
import { QuantityStepper } from "@/components/enquiry/quantity-stepper";
import { ProductCard } from "@/components/products/product-card";
import { CountryFlags } from "@/components/shared/country-flags";
import { Badge } from "@/components/ui/badge";
import {
  hasAnySpec,
  isHalal,
  parseProductSpecs,
} from "@/lib/product-specs";
import type { Product } from "@/types";

function SpecRow({
  label,
  value,
}: {
  label: string;
  value?: React.ReactNode;
}) {
  if (!value) return null;
  return (
    <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 px-4 py-2.5 text-sm odd:bg-light-gray/60 sm:px-5">
      <dt className="text-muted">{label}</dt>
      <dd className="break-words font-medium text-dark-gray">{value}</dd>
    </div>
  );
}

function SpecCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-white">
      <h2 className="border-b border-border px-4 py-3 text-base font-bold text-dark-gray sm:px-5">
        {title}
      </h2>
      <dl>{children}</dl>
    </section>
  );
}

interface ProductDetailContentProps {
  product: Product;
  related: Product[];
}

export function ProductDetailContent({ product, related }: ProductDetailContentProps) {
  const moq = Math.max(1, product.moq || 1);
  const [quantity, setQuantity] = useState(moq);

  const specs = useMemo(
    () => parseProductSpecs(product.specifications),
    [product.specifications],
  );

  const unavailable = product.soldOut || product.isActive === false;

  const buyBox = (
    <div className="rounded-xl border border-border bg-white p-4 shadow-sm sm:p-5">
      <ProductPriceBlock
        minPrice={product.minPrice}
        maxPrice={product.maxPrice}
        currency={product.currency}
        moq={product.moq}
        unit={product.unit}
      />

      {!unavailable && (
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="text-sm font-semibold text-dark-gray">Quantity</span>
          <QuantityStepper
            size="lg"
            value={quantity}
            min={moq}
            unit={product.unit}
            label={product.name}
            onChange={setQuantity}
          />
        </div>
      )}
      <ProductEnquiryActions
        product={product}
        quantity={quantity}
        variant="page"
        className="mt-4"
      />
    </div>
  );

  const productDetails = (
    <>
      {hasAnySpec(specs, [
        "brand",
        "species",
        "varietyName",
        "productCode",
        "cultivationType",
        "grade",
        "shelfLife",
      ]) || product.country ? (
        <SpecCard title="Product Details">
          <SpecRow label="Product Name" value={product.name} />
          <SpecRow label="Brand" value={specs.brand} />
          <SpecRow label="Type / Species" value={specs.species} />
          <SpecRow label="Variety Name" value={specs.varietyName} />
          <SpecRow label="Product Code" value={specs.productCode} />
          <SpecRow label="Cultivation Type" value={specs.cultivationType} />
          <SpecRow label="Grade" value={specs.grade} />
          {product.country && (
            <SpecRow
              label="Country of Origin"
              value={<CountryFlags countries={product.country} />}
            />
          )}
          <SpecRow label="Shelf Life" value={specs.shelfLife} />
        </SpecCard>
      ) : null}

      {(specs.aboutVariety || product.description) && (
        <section className="rounded-xl border border-border bg-white px-4 py-3 sm:px-5">
          <h2 className="text-base font-bold text-dark-gray">About this product</h2>
          <p className="mt-2 text-base leading-relaxed text-muted">
            {specs.aboutVariety || product.description}
          </p>
        </section>
      )}

      {hasAnySpec(specs, [
        "packSize",
        "packagingType",
        "packagingWeight",
        "unitsPerPackaging",
        "packagingPerTon",
        "packagingPerContainer",
      ]) && (
        <SpecCard title="Stock Dimensions">
          <SpecRow label="Pack / Unit Size" value={specs.packSize} />
          <SpecRow label="Packaging Type" value={specs.packagingType} />
          <SpecRow label="Packaging Weight" value={specs.packagingWeight} />
          <SpecRow label="Units per Packaging Type" value={specs.unitsPerPackaging} />
          <SpecRow label="Packaging Type Qty per Ton" value={specs.packagingPerTon} />
          <SpecRow
            label="Packaging Type Qty per Container"
            value={specs.packagingPerContainer}
          />
        </SpecCard>
      )}

      {hasAnySpec(specs, [
        "pricePerKg",
        "pricePerPackaging",
        "sellingRange",
        "storage",
        "temperature",
        "halalStatus",
        "hasTechSpecSheet",
      ]) && (
        <SpecCard title="Quick Details">
          <SpecRow
            label="Price per Kg"
            value={specs.pricePerKg ? `$${specs.pricePerKg}/Kg` : undefined}
          />
          <SpecRow
            label="Price per Packaging Type"
            value={specs.pricePerPackaging ? `$${specs.pricePerPackaging}` : undefined}
          />
          <SpecRow label="Selling Range" value={specs.sellingRange} />
          <SpecRow label="Storage" value={specs.storage} />
          <SpecRow label="Temperature" value={specs.temperature} />
          <SpecRow label="Halal Status" value={specs.halalStatus} />
          <SpecRow
            label="Product Technical Specification Sheet"
            value={specs.hasTechSpecSheet}
          />
        </SpecCard>
      )}
    </>
  );

  const shippingAndExtra = (
    <>
      {hasAnySpec(specs, [
        "shippingFrom",
        "shippingMode",
        "port",
        "containerType",
        "incoterm",
        "leadTimeDays",
      ]) && (
        <SpecCard title="Shipping Information">
          {specs.shippingFrom && (
            <SpecRow
              label="Shipping from"
              value={<CountryFlags countries={specs.shippingFrom} />}
            />
          )}
          <SpecRow label="Shipping Mode" value={specs.shippingMode} />
          <SpecRow label="Port" value={specs.port} />
          <SpecRow label="Container type" value={specs.containerType} />
          <SpecRow label="Price Option (INCOTERM)" value={specs.incoterm} />
          <SpecRow label="Lead time of supply" value={specs.leadTimeDays} />
        </SpecCard>
      )}

      {hasAnySpec(specs, [
        "hsCode",
        "storageTemperature",
        "transportTemperature",
        "productType",
      ]) && (
        <SpecCard title="Additional Information">
          <SpecRow label="HS Code" value={specs.hsCode} />
          <SpecRow label="Storage Temperature" value={specs.storageTemperature} />
          <SpecRow
            label="Transportation Temperature"
            value={specs.transportTemperature}
          />
          <SpecRow label="Product Type" value={specs.productType} />
        </SpecCard>
      )}
    </>
  );

  return (
    <>
      <div className="grid gap-5 md:grid-cols-2 md:items-start lg:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)] lg:gap-8">
        <ProductImageGallery
          displayImage={product.displayImage}
          additionalImages={product.additionalImages}
          comingSoon={product.comingSoon}
          alt={product.name}
          className="max-w-none"
        />
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <div className="mb-2 flex flex-wrap gap-2 empty:hidden">
                {product.isNew && <Badge variant="new">New</Badge>}
                {product.featured && <Badge variant="featured">Featured</Badge>}
                {isHalal(specs) && <Badge>Halal</Badge>}
                {product.soldOut && <Badge variant="soldOut">Sold out</Badge>}
                {product.isActive === false && (
                  <Badge variant="soldOut">Unavailable</Badge>
                )}
              </div>
              <h1 className="text-2xl font-bold leading-snug text-dark-gray sm:text-3xl">
                {product.name}
              </h1>
              {product.country && (
                <div className="mt-2 text-sm text-muted">
                  <CountryFlags countries={product.country} />
                </div>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
              <ProductFavoriteButton productId={product.id} />
              <ProductShareButton product={product} />
            </div>
          </div>
          {buyBox}
        </div>
      </div>

      {/* Two balanced columns, however many sections a product has */}
      <div className="mt-6 gap-5 *:mb-4 *:break-inside-avoid sm:mt-8 sm:*:mb-5 lg:columns-2">
        {productDetails}
        {shippingAndExtra}
      </div>

      {related.length > 0 && (
        <div className="mt-10 sm:mt-14">
          <h2 className="mb-4 text-lg font-bold text-dark-gray sm:mb-6 sm:text-xl lg:text-2xl">
            More from this category
          </h2>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} animate={false} />
            ))}
          </div>
        </div>
      )}

      {/* Phones: the enquiry button stays in reach while reading */}
      {!unavailable && (
        <>
          <div className="h-16 lg:hidden" aria-hidden />
          <div className="fixed inset-x-0 bottom-0 z-[90] border-t border-border bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
            <ProductEnquiryActions product={product} quantity={quantity} variant="bar" />
          </div>
        </>
      )}
    </>
  );
}
