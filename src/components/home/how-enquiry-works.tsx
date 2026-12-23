"use client";

import { ClipboardList, MessageSquareText, PackageSearch } from "lucide-react";
import { AnimatedSection } from "@/components/shared/animated-section";
import { useWhatsApp } from "@/hooks/use-whatsapp";

const STEPS = [
  {
    Icon: PackageSearch,
    title: "Choose products",
    text: "Add what you need to your enquiry list. You do not need an account.",
  },
  {
    Icon: ClipboardList,
    title: "Check your list",
    text: "Set the quantities and tell us where to deliver.",
  },
  {
    Icon: MessageSquareText,
    title: "Send it on WhatsApp",
    text: "WhatsApp opens with your list written out. We reply there with a quote.",
  },
];

/** Only shown while WhatsApp enquiries are switched on in Admin. */
export function HowEnquiryWorks() {
  const { number } = useWhatsApp();
  if (!number) return null;

  return (
    <AnimatedSection className="bg-secondary py-10 text-white sm:py-14">
      <div className="container-main">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          How to get a quote
        </h2>
        <ol className="mt-6 grid gap-6 sm:mt-8 md:grid-cols-3 md:gap-8">
          {STEPS.map(({ Icon, title, text }, i) => (
            <li key={title} className="flex gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-secondary">
                <Icon className="h-6 w-6" />
              </span>
              <div>
                <h3 className="text-lg font-bold">
                  {i + 1}. {title}
                </h3>
                <p className="mt-1 text-base leading-relaxed text-white/85">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </AnimatedSection>
  );
}
