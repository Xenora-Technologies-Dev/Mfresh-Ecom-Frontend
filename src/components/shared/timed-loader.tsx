"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useClerk } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { PageLoader } from "@/components/shared/page-loader";

interface TimedLoaderProps {
  label?: string;
  /** After this long, show an explanation and a way out (journey F09). */
  timeoutMs?: number;
  /** Show "Sign out" in the fallback (for signed-in states). */
  allowSignOut?: boolean;
}

export function TimedLoader({
  label = "Loading…",
  timeoutMs = 10_000,
  allowSignOut = true,
}: TimedLoaderProps) {
  const [timedOut, setTimedOut] = useState(false);
  const clerk = useClerk();

  useEffect(() => {
    const t = setTimeout(() => setTimedOut(true), timeoutMs);
    return () => clearTimeout(t);
  }, [timeoutMs]);

  if (!timedOut) return <PageLoader label={label} />;

  return (
    <div
      data-testid="loader-timeout"
      className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 py-16 text-center"
    >
      <h2 className="text-xl font-semibold text-dark-gray">
        This is taking longer than expected
      </h2>
      <p className="max-w-md text-sm text-muted">
        Your account details didn&apos;t load. This can happen on a slow
        connection or when your browser blocks sign-in cookies.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button size="sm" onClick={() => window.location.reload()}>
          Retry
        </Button>
        {allowSignOut && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => void clerk.signOut({ redirectUrl: "/" })}
          >
            Sign out
          </Button>
        )}
        <Button size="sm" variant="ghost" asChild>
          <Link href="/">Back to home</Link>
        </Button>
      </div>
    </div>
  );
}
