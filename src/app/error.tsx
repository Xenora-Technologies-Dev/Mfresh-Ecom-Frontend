"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";

export default function RootError({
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
          title="Something went wrong"
          message="This page couldn't load. Please try again in a moment."
          onRetry={reset}
        >
          <Button size="sm" variant="outline" asChild>
            <Link href="/">Back to home</Link>
          </Button>
        </ErrorState>
      </div>
    </section>
  );
}
