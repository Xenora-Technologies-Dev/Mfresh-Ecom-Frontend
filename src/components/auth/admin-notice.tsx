"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { useClerk } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { getOpsPortalUrl } from "@/lib/auth/roles";

/**
 * Admins have no storefront dashboard. Instead of silently redirecting (which
 * looped when the admin host was unreachable — journey F04), explain and link.
 */
export function AdminNotice({ email }: { email?: string }) {
  const clerk = useClerk();
  const opsUrl = getOpsPortalUrl();

  return (
    <div
      data-testid="admin-notice"
      className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center gap-4 px-6 py-16 text-center"
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-muted text-primary">
        <ShieldCheck className="h-7 w-7" />
      </div>
      <h1 className="text-2xl font-bold text-dark-gray">
        You&apos;re signed in as an administrator
      </h1>
      <p className="text-sm text-muted">
        {email ? <strong>{email}</strong> : "This account"} manages M Fresh from
        the Operations portal. Admin accounts can&apos;t register as a buyer or
        seller or send enquiries. To shop, sign out and use a separate buyer or
        seller account.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button asChild>
          <a href={opsUrl}>Open the Operations portal</a>
        </Button>
        <Button
          variant="outline"
          onClick={() => void clerk.signOut({ redirectUrl: "/" })}
        >
          Sign out
        </Button>
        <Button variant="ghost" asChild>
          <Link href="/">Back to the storefront</Link>
        </Button>
      </div>
    </div>
  );
}
