"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface QuantityStepperProps {
  value: number;
  min: number;
  unit: string;
  /** Product name, for screen readers */
  label: string;
  onChange: (quantity: number) => void;
  size?: "sm" | "lg";
}

export function QuantityStepper({
  value,
  min,
  unit,
  label,
  onChange,
  size = "sm",
}: QuantityStepperProps) {
  const button = cn(
    "flex items-center justify-center text-dark-gray hover:bg-light-gray disabled:opacity-40",
    size === "lg" ? "h-11 w-11" : "h-9 w-9",
  );
  return (
    <div className="inline-flex items-center overflow-hidden rounded-lg border border-border bg-white">
      <button
        type="button"
        aria-label={`Decrease quantity of ${label}`}
        className={button}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        <Minus className="h-4 w-4" />
      </button>
      {/* Remounts when the value changes elsewhere, so the draft follows it */}
      <QuantityInput
        key={value}
        value={value}
        min={min}
        label={label}
        onCommit={onChange}
      />
      <span className="pr-2 text-xs font-medium text-muted">{unit}</span>
      <button
        type="button"
        aria-label={`Increase quantity of ${label}`}
        className={button}
        onClick={() => onChange(value + 1)}
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}

/** Free typing; the minimum order is applied on blur or Enter. */
function QuantityInput({
  value,
  min,
  label,
  onCommit,
}: {
  value: number;
  min: number;
  label: string;
  onCommit: (quantity: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  const commit = () => {
    const n = Math.floor(Number(draft));
    const next = Number.isFinite(n) && draft.trim() ? Math.max(min, n) : value;
    setDraft(String(next));
    if (next !== value) onCommit(next);
  };
  return (
    <input
      type="number"
      inputMode="numeric"
      min={min}
      aria-label={`Quantity of ${label}`}
      className="w-12 bg-transparent text-center text-sm font-semibold tabular-nums outline-none [appearance:textfield] focus-visible:bg-primary-muted"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit();
      }}
    />
  );
}
