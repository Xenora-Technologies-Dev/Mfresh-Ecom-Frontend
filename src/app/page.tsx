import type { ComponentType } from "react";
import { CountriesSection } from "@/components/home/countries-section";
import { FoodCategoriesGrid } from "@/components/home/food-categories-grid";
import { HeroBanner } from "@/components/home/hero-section";
import { HowEnquiryWorks } from "@/components/home/how-enquiry-works";
import {
  FeaturedProductsSection,
  NewArrivalsSection,
} from "@/components/home/product-sections";
import { PromoBannersSection } from "@/components/home/promo-banners";
import { TestimonialsSection } from "@/components/home/testimonials";
import { TrustBar } from "@/components/home/trust-bar";
import { WhyChooseUsSection } from "@/components/home/why-choose-us";
import { api } from "@/lib/api/client";
import type { SiteSettings } from "@/lib/api/settings";

export const revalidate = 30;

/** Keys match the Homepage screen in Admin (lib/homepage-layout.ts there). */
const SECTIONS: Record<string, ComponentType> = {
  categories: FoodCategoriesGrid,
  offers: PromoBannersSection,
  featured: FeaturedProductsSection,
  how_enquiry_works: HowEnquiryWorks,
  new_arrivals: NewArrivalsSection,
  countries: CountriesSection,
  trust_bar: TrustBar,
  why_choose_us: WhyChooseUsSection,
  testimonials: TestimonialsSection,
};

const DEFAULT_ORDER = [
  "categories",
  "featured",
  "how_enquiry_works",
  "new_arrivals",
  "countries",
  "trust_bar",
];

/** Sections staff switched on, in their order; the default until they do. */
async function getSectionOrder(): Promise<string[]> {
  try {
    const { homepage_layout: layout } = await api<SiteSettings>(
      "/public/settings/site",
      { next: { revalidate } },
    );
    if (!Array.isArray(layout)) return DEFAULT_ORDER;
    return layout.filter((s) => s.enabled && s.key in SECTIONS).map((s) => s.key);
  } catch {
    return DEFAULT_ORDER;
  }
}

export default async function HomePage() {
  const order = await getSectionOrder();
  return (
    <>
      <HeroBanner />
      {order.map((key) => {
        const Section = SECTIONS[key];
        return <Section key={key} />;
      })}
    </>
  );
}
