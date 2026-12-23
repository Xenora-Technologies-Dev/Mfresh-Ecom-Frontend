"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getHeroBanners } from "@/lib/api/banners";
import { useBoot } from "@/providers/boot-provider";
import { Button } from "@/components/ui/button";
import { getBrowseCategories } from "@/lib/api/categories";
import { cn } from "@/lib/utils";

const BANNER_SLIDE_MS = 5_500;

const POPULAR_CATEGORIES = 5;

function HeroIntro() {
  const { data: categories = [] } = useQuery({
    queryKey: ["browse-categories"],
    queryFn: getBrowseCategories,
    staleTime: 10 * 60 * 1000,
  });
  const popular = [...categories]
    .sort((a, b) => b.productCount - a.productCount)
    .slice(0, POPULAR_CATEGORIES);

  return (
    <div>
      <h1 className="text-3xl font-bold leading-tight tracking-tight text-dark-gray sm:text-4xl xl:text-5xl">
        Wholesale food, sourced worldwide
      </h1>
      <p className="mt-3 text-base leading-relaxed text-muted sm:text-lg">
        Food products for importers, wholesalers and retailers. Tell us what you
        need and we will send you a quote.
      </p>
      <Button size="lg" className="mt-5 w-full sm:w-auto" asChild>
        <Link href="/products">Browse all products</Link>
      </Button>
      {popular.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {popular.map((c) => (
            <Link
              key={c.id}
              href={`/categories/${c.slug}`}
              className="inline-flex min-h-10 items-center rounded-full border border-border bg-white px-4 text-sm font-semibold text-dark-gray transition-colors hover:border-primary hover:text-primary"
            >
              {c.name}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function HeroBanner() {
  return (
    <section className="border-b border-border bg-hero-gray">
      <div className="container-main grid items-center gap-6 py-6 sm:py-10 lg:grid-cols-[5fr_7fr] lg:gap-10">
        <HeroIntro />
        <BannerCarousel />
      </div>
    </section>
  );
}

/** Banners are 1920 x 800, so the frame keeps 12:5 and never crops their text. */
const FRAME = "relative aspect-[12/5] w-full overflow-hidden rounded-2xl";

const ARROW =
  "flex h-10 w-10 items-center justify-center rounded-full border border-border bg-white text-secondary transition-colors hover:bg-secondary hover:text-white";

function BannerCarousel() {
  const { markHeroReady } = useBoot();
  const { data: banners = [], isFetched, isError } = useQuery({
    queryKey: ["banners", "hero"],
    queryFn: getHeroBanners,
    staleTime: 60 * 1000,
  });

  const [bannerIndex, setBannerIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [heroReady, setHeroReady] = useState(false);
  const [isNarrow, setIsNarrow] = useState(false);

  const hasBanners = banners.length > 0;

  useEffect(() => {
    if (!isFetched && !isError) return;
    setHeroReady(true);
    markHeroReady();
  }, [isFetched, isError, markHeroReady]);

  // Don't leave the first home paint waiting on a hung banner request.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setHeroReady(true);
      markHeroReady();
    }, 3_000);
    return () => window.clearTimeout(timer);
  }, [markHeroReady]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const sync = () => setIsNarrow(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!isFetched) return;
    banners.forEach((b) => {
      [b.image, b.mobileImage].forEach((src) => {
        if (!src) return;
        const img = new window.Image();
        img.src = src;
      });
    });
  }, [isFetched, banners]);

  useEffect(() => {
    if (paused || banners.length <= 1) return;
    const timer = setTimeout(() => {
      setBannerIndex((i) => (i + 1) % banners.length);
    }, BANNER_SLIDE_MS);
    return () => clearTimeout(timer);
  }, [bannerIndex, paused, banners.length]);

  const step = (by: number) =>
    setBannerIndex((i) => (i + by + banners.length) % banners.length);

  if (!heroReady) return <div className={cn(FRAME, "bg-white/60")} aria-hidden />;
  if (!hasBanners) return null;

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      role="region"
      aria-roledescription="carousel"
      aria-label="Highlights"
    >
      <div className={cn(FRAME, "bg-white shadow-md")}>
        <div className="absolute inset-0">
          {banners.map((s, i) => {
            const isActive = i === bannerIndex;
            const src =
              isNarrow && s.mobileImage ? s.mobileImage : s.image || s.mobileImage;
            const content = src ? (
              <Image
                src={src}
                alt={s.ctaText || s.title || "Hero banner"}
                fill
                className="object-contain"
                priority={i === 0}
                sizes="(max-width: 1023px) 100vw, 760px"
              />
            ) : (
              <div className="h-full w-full bg-hero-gray" />
            );

            return (
              <div
                key={s.id}
                className={cn(
                  "absolute inset-0 transition-opacity duration-700 ease-in-out",
                  isActive ? "opacity-100" : "pointer-events-none opacity-0",
                )}
                aria-hidden={!isActive}
              >
                {s.ctaLink ? (
                  <Link
                    href={s.ctaLink}
                    className="group relative block h-full w-full cursor-pointer"
                    aria-label={s.ctaText || "View more"}
                    tabIndex={isActive ? 0 : -1}
                  >
                    {content}
                  </Link>
                ) : (
                  <div className="relative h-full w-full">{content}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {banners.length > 1 && (
        <div className="mt-3 flex items-center justify-center gap-2">
          <button
            type="button"
            aria-label="Previous banner"
            onClick={() => step(-1)}
            className={ARROW}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          {banners.map((s, i) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Banner ${i + 1}`}
              aria-current={i === bannerIndex}
              onClick={() => setBannerIndex(i)}
              className="flex h-10 items-center px-1"
            >
              <span
                className={cn(
                  "block h-2 rounded-full transition-all",
                  i === bannerIndex ? "w-7 bg-secondary" : "w-2 bg-secondary/40",
                )}
              />
            </button>
          ))}
          <button
            type="button"
            aria-label="Next banner"
            onClick={() => step(1)}
            className={ARROW}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
}
