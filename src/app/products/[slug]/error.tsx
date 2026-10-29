"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";

/** API down or slow: a real error page with Retry, not a fake "Not Found". */
export default function ProductError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="py-16">
      <div className="container-main">
        <ErrorState
          title="We couldn't load this product"
          message="Our catalogue is temporarily unavailable. Please try again in a moment."
          onRetry={reset}
        >
          <Button size="sm" variant="outline" asChild>
            <Link href="/products">Browse all products</Link>
          </Button>
        </ErrorState>
      </div>
    </section>
  );
}
