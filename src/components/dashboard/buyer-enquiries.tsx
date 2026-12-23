"use client";

import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { listOrders } from "@/lib/api/orders";
import { listMyLeads, type LeadRecord } from "@/lib/api/leads";
import { ErrorState } from "@/components/shared/error-state";

export function formatDate(value: string): string {
  try {
    return new Date(value).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return value;
  }
}

export const STATUS_STYLES: Record<string, string> = {
  OPENED: "bg-sky-50 text-sky-700",
  RECEIVED: "bg-emerald-50 text-emerald-700",
  NEW: "bg-sky-50 text-sky-700",
  PLACED: "bg-sky-50 text-sky-700",
  CONTACTED: "bg-amber-50 text-amber-700",
  QUOTED: "bg-violet-50 text-violet-700",
  CLOSED: "bg-gray-100 text-gray-600",
  CANCELLED: "bg-gray-100 text-gray-600",
  UNDER_VERIFICATION: "bg-amber-50 text-amber-700",
  VERIFIED: "bg-emerald-50 text-emerald-700",
  REJECTED: "bg-red-50 text-red-700",
};

const STATUS_LABELS: Record<string, string> = {
  OPENED: "Opened in WhatsApp",
  RECEIVED: "Received",
};

export function StatusPill({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
        STATUS_STYLES[status] ?? "bg-gray-100 text-gray-600"
      }`}
    >
      {STATUS_LABELS[status] ?? status.replace(/_/g, " ")}
    </span>
  );
}

export type EnquiryRow = {
  id: string;
  source: "order" | "lead";
  number: string;
  kind: string;
  status: string;
  summary: string;
  createdAt: string;
};

const LEAD_TYPES = new Set(["quote", "wishlist", "role_request"]);
const LEAD_LABEL: Record<string, string> = {
  quote: "Quick quote",
  wishlist: "Wishlist",
  role_request: "Role request",
};

/** Both cart enquiries (orders) and quick-quote/wishlist leads for this user. */
export function useBuyerEnquiries() {
  const { userId, isLoaded, isSignedIn } = useAuth();
  const enabled = Boolean(isLoaded && isSignedIn && userId);

  const orders = useQuery({
    queryKey: ["buyer-enquiries", userId],
    // The API scopes this to the signed-in user; no client-supplied id.
    queryFn: () => listOrders({ kind: "BUYER_ORDER", limit: 50 }),
    enabled,
  });
  const leads = useQuery({
    queryKey: ["buyer-leads", userId],
    queryFn: () => listMyLeads({ limit: 50 }),
    enabled,
  });

  const cartRows: EnquiryRow[] = (orders.data?.data ?? []).map((order) => ({
    id: order.id,
    source: "order",
    number: order.orderNumber,
    kind: order.channel === "WHATSAPP" ? "WhatsApp enquiry" : "Cart enquiry",
    status: order.status === "PLACED" ? "NEW" : order.status,
    summary: `${order.items?.length ?? 0} item(s)`,
    createdAt: order.createdAt,
  }));

  const leadRows: EnquiryRow[] = (leads.data?.data ?? [])
    .filter((l: LeadRecord) => LEAD_TYPES.has(l.type))
    .map((l: LeadRecord) => ({
      id: l.id,
      source: "lead",
      number: l.id.slice(-8).toUpperCase(),
      kind: LEAD_LABEL[l.type] ?? l.type,
      status: (l.status || (l.isRead ? "CONTACTED" : "NEW")).toUpperCase(),
      summary: l.subject || l.type,
      createdAt: l.createdAt,
    }));

  const rows = [...cartRows, ...leadRows].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  return {
    rows,
    isLoading: !enabled || orders.isLoading || leads.isLoading,
    error: orders.error ?? leads.error ?? null,
    refetch: () => {
      void orders.refetch();
      void leads.refetch();
    },
    isRefetching: orders.isRefetching || leads.isRefetching,
  };
}

export function BuyerEnquiriesTable({
  data,
}: {
  data: ReturnType<typeof useBuyerEnquiries>;
}) {
  const { rows, isLoading, error, refetch, isRefetching } = data;

  if (error) {
    return (
      <ErrorState
        title="We couldn't load your enquiries"
        error={error}
        onRetry={refetch}
        retrying={isRefetching}
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-white shadow-sm">
      {isLoading ? (
        <div className="p-8 text-center text-sm text-muted">Loading enquiries…</div>
      ) : rows.length === 0 ? (
        <div className="p-8 text-center text-sm text-muted">
          You haven&apos;t sent any enquiries yet. Choose a product and
          enquire on WhatsApp.
        </div>
      ) : (
        <table className="w-full text-left text-sm" data-testid="enquiries-table">
          <thead className="border-b border-border bg-light-gray/40 text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3">Ref</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Summary</th>
              <th className="px-4 py-3">Sent</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={`${row.source}-${row.id}`} className="hover:bg-primary/5">
                <td className="px-4 py-3 font-medium text-dark-gray">
                  <Link
                    href={`/buyer/enquiries/${encodeURIComponent(row.id)}?type=${row.source}`}
                    className="text-primary hover:underline"
                  >
                    {row.number}
                  </Link>
                </td>
                <td className="px-4 py-3 text-muted">{row.kind}</td>
                <td className="px-4 py-3">
                  <StatusPill status={row.status} />
                </td>
                <td className="px-4 py-3 text-muted">{row.summary}</td>
                <td className="px-4 py-3 text-muted">{formatDate(row.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
