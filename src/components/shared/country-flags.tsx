import { CountryFlagIcon } from "@/components/shared/country-flag-icon";
import { splitCountries } from "@/lib/countries";
import { cn } from "@/lib/utils";

interface CountryFlagsProps {
  /** One country or a comma-separated list, e.g. "Oman, India" */
  countries?: string | null;
  size?: number;
  /**
   * "compact": every flag in a row, then the names on one line (cards).
   * "list": each flag beside its own name (detail pages).
   */
  variant?: "compact" | "list";
  className?: string;
}

export function CountryFlags({
  countries,
  size = 18,
  variant = "list",
  className,
}: CountryFlagsProps) {
  const names = splitCountries(countries);
  if (!names.length) return null;

  if (variant === "compact") {
    const label = names.join(", ");
    return (
      <div
        className={cn("flex min-w-0 flex-wrap items-center gap-1", className)}
        title={label}
      >
        {names.map((name) => (
          <CountryFlagIcon key={name} country={name} size={size} />
        ))}
        <span className="min-w-0 max-w-full truncate">{label}</span>
      </div>
    );
  }

  return (
    <span
      className={cn("inline-flex flex-wrap items-center gap-x-3 gap-y-1", className)}
    >
      {names.map((name) => (
        <span key={name} className="inline-flex items-center gap-1.5">
          <CountryFlagIcon country={name} size={size} />
          <span>{name}</span>
        </span>
      ))}
    </span>
  );
}
