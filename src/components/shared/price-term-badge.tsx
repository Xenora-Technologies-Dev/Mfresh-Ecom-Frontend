import { PRICE_TERM, PRICE_TERM_LONG } from "@/lib/price-basis";
import { cn } from "@/lib/utils";

/** "FOB" tag shown next to every price. */
export function PriceTermBadge({ className }: { className?: string }) {
  return (
    <abbr
      title={PRICE_TERM_LONG}
      className={cn(
        "inline-flex shrink-0 items-center rounded border border-primary/30 bg-primary-muted px-1 py-px text-xs font-bold leading-tight tracking-wide text-primary no-underline",
        className,
      )}
    >
      {PRICE_TERM}
    </abbr>
  );
}
