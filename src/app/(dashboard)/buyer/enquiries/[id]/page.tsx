"use client";

import { PRICE_TERM, PRICE_UNIT } from "@/lib/price-basis";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { getOrder, type Order } from "@/lib/api/orders";
import { getMyLead, type LeadRecord } from "@/lib/api/leads";
import { ApiError } from "@/lib/api/client";
import { ErrorState } from "@/components/shared/error-state";
import { formatDate, StatusPill } from "@/components/dashboard/buyer-enquiries";
import { Button } from "@/components/ui/button";

function money(value: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(value);
  } catch {
    return `${value} ${currency}`;
  }
}

function OrderDetail({ order }: { order: Order }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-2xl font-bold text-dark-gray">{order.orderNumber}</h2>
        <StatusPill status={order.status === "PLACED" ? "NEW" : order.status} />
      </div>
      <p className="text-sm text-muted">
        {order.channel === "WHATSAPP" ? "Opened in WhatsApp" : "Cart enquiry sent"}{" "}
        {formatDate(order.createdAt)} · last update{" "}
        {formatDate(order.updatedAt)}
      </p>
      <div className="overflow-hidden rounded-xl border border-border bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-light-gray/40 text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Quantity</th>
              <th className="px-4 py-3">Indicative price</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {order.items.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-3 font-medium text-dark-gray">
                  {item.productSlug ? (
                    <Link href={`/products/${item.productSlug}`} className="hover:text-primary">
                      {item.productName}
                    </Link>
                  ) : (
                    item.productName
                  )}
                </td>
                <td className="px-4 py-3 text-muted">
                  {item.quantity} {item.moqUnit}
                </td>
                <td className="px-4 py-3 text-muted">
                  {PRICE_TERM} {money(item.price, item.currency)} / {PRICE_UNIT}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Reply text={order.adminNotes} />
    </>
  );
}

function LeadDetail({ lead }: { lead: LeadRecord }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-2xl font-bold text-dark-gray">
          {lead.subject || "Enquiry"}
        </h2>
        <StatusPill status={(lead.status || "NEW").toUpperCase()} />
      </div>
      <p className="text-sm text-muted">
        Ref {lead.id.slice(-8).toUpperCase()} · sent {formatDate(lead.createdAt)}
      </p>
      {lead.message && (
        <div className="whitespace-pre-wrap rounded-xl border border-border bg-white p-5 text-sm text-dark-gray shadow-sm">
          {lead.message}
        </div>
      )}
      <Reply text={lead.adminNotes} />
    </>
  );
}

function Reply({ text }: { text?: string | null }) {
  return (
    <div className="rounded-xl border border-primary/20 bg-primary/5 p-5">
      <h3 className="text-sm font-semibold text-dark-gray">Reply from M Fresh</h3>
      <p className="mt-2 whitespace-pre-wrap text-sm text-muted">
        {text?.trim() ||
          "No reply yet. Our team usually responds within one business day by email or phone."}
      </p>
    </div>
  );
}

export default function EnquiryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const type = useSearchParams().get("type") === "lead" ? "lead" : "order";
  const { isLoaded, isSignedIn } = useAuth();

  const query = useQuery({
    queryKey: ["enquiry", type, id],
    queryFn: async () =>
      type === "lead"
        ? ({ kind: "lead", lead: await getMyLead(id) } as const)
        : ({ kind: "order", order: await getOrder(id) } as const),
    enabled: Boolean(isLoaded && isSignedIn && id),
    retry: (count, err) => !(err instanceof ApiError && err.isNotFound) && count < 2,
  });

  return (
    <div className="space-y-5">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/buyer/enquiries">
          <ArrowLeft className="h-4 w-4" /> My enquiries
        </Link>
      </Button>
      {query.error ? (
        query.error instanceof ApiError && query.error.isNotFound ? (
          <ErrorState
            title="Enquiry not found"
            message="This enquiry doesn't exist or belongs to another account."
          />
        ) : (
          <ErrorState
            title="We couldn't load this enquiry"
            error={query.error}
            onRetry={() => void query.refetch()}
            retrying={query.isRefetching}
          />
        )
      ) : !query.data ? (
        <div className="p-8 text-center text-sm text-muted">Loading…</div>
      ) : query.data.kind === "order" ? (
        <OrderDetail order={query.data.order} />
      ) : (
        <LeadDetail lead={query.data.lead} />
      )}
    </div>
  );
}
