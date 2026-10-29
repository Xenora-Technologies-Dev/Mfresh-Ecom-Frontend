"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeftRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { requestRoleChange } from "@/lib/api/leads";
import { apiErrorMessage } from "@/lib/api/client";
import { getDashboardPath, type SignupPortalRole } from "@/lib/auth/roles";

/**
 * A signed-in buyer who asks to sell (or the reverse). One Clerk account has
 * one role, so this files a request for the M Fresh team (journey F35).
 */
export function RoleRequestPanel({
  currentRole,
  requestedRole,
  email,
  name,
  company,
}: {
  currentRole: SignupPortalRole;
  requestedRole: SignupPortalRole;
  email: string;
  name: string;
  company?: string;
}) {
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async () => {
    setSending(true);
    try {
      await requestRoleChange({
        requestedRole,
        currentRole,
        contactName: name,
        email,
        businessName: company,
        message: note,
      });
      setSent(true);
    } catch (err) {
      toast.error(apiErrorMessage(err, "Could not send your request."));
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      data-testid="role-request"
      className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center gap-4 px-6 py-16 text-center"
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-muted text-primary">
        <ArrowLeftRight className="h-7 w-7" />
      </div>
      <h1 className="text-2xl font-bold text-dark-gray">
        You already have a {currentRole} account
      </h1>
      {sent ? (
        <p className="text-sm text-muted">
          Thanks — we&apos;ve received your request for {requestedRole} access.
          Our team will contact you at <strong>{email}</strong>.
        </p>
      ) : (
        <>
          <p className="text-sm text-muted">
            <strong>{email}</strong> is registered as a {currentRole}. To also{" "}
            {requestedRole === "seller" ? "sell on" : "buy from"} M Fresh, send
            us a request and we&apos;ll enable it for your business.
          </p>
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional: tell us what you'd like to buy or sell"
            className="w-full"
            maxLength={2000}
          />
          <Button onClick={submit} disabled={sending}>
            {sending ? "Sending…" : `Request ${requestedRole} access`}
          </Button>
        </>
      )}
      <Button variant="ghost" asChild>
        <Link href={getDashboardPath(currentRole)}>
          Go to my {currentRole} dashboard
        </Link>
      </Button>
    </div>
  );
}
