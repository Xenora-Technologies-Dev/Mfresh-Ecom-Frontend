"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";

interface ErrorStateProps {
  title?: string;
  error?: unknown;
  message?: string;
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
  children?: React.ReactNode;
}

/** Shown instead of an empty state when a request failed (journey F30/F36/F37). */
export function ErrorState({
  title = "We couldn't load this",
  error,
  message,
  onRetry,
  retrying,
  className,
  children,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      data-testid="error-state"
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-amber-200 bg-amber-50/60 px-6 py-12 text-center",
        className,
      )}
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h3 className="text-lg font-semibold text-dark-gray">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-muted">
        {message ?? apiErrorMessage(error, "Please try again in a moment.")}
      </p>
      {(onRetry || children) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {onRetry && (
            <Button size="sm" onClick={onRetry} disabled={retrying}>
              <RefreshCw className={cn("h-4 w-4", retrying && "animate-spin")} />
              {retrying ? "Retrying…" : "Try again"}
            </Button>
          )}
          {children}
        </div>
      )}
    </div>
  );
}
