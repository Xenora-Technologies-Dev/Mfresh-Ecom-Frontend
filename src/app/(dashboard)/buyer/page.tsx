"use client";

import Link from "next/link";
import { ShoppingBag, ClipboardList, ArrowRight, MessageSquare } from "lucide-react";
import { useStorefrontUser } from "@/hooks/use-storefront-user";
import { Button } from "@/components/ui/button";
import {
  BuyerEnquiriesTable,
  useBuyerEnquiries,
} from "@/components/dashboard/buyer-enquiries";

export default function BuyerDashboardPage() {
  const { user } = useStorefrontUser();
  const enquiries = useBuyerEnquiries();
  const { rows, isLoading, error } = enquiries;
  const openCount = rows.filter((r) =>
    ["NEW", "CONTACTED", "QUOTED", "PLACED"].includes(r.status),
  ).length;

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/5 via-white to-white p-8 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-primary">Buyer workspace</p>
            <h2 className="mt-1 text-2xl font-bold text-dark-gray">
              Welcome back, {user?.name ?? "Buyer"}
            </h2>
            <p className="mt-2 max-w-xl text-muted">
              Browse the catalogue, send enquiries, and track responses from our team here.
              No payment is taken on the platform.
            </p>
          </div>
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <ShoppingBag className="h-7 w-7" />
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted">Open enquiries</p>
              <p className="mt-1 text-3xl font-bold text-dark-gray">
                {isLoading ? "…" : error ? "–" : openCount}
              </p>
            </div>
            <div className="rounded-xl bg-primary/10 p-3 text-primary">
              <ClipboardList className="h-5 w-5" />
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted">Total enquiries</p>
              <p className="mt-1 text-3xl font-bold text-dark-gray">
                {isLoading ? "…" : error ? "–" : rows.length}
              </p>
            </div>
            <div className="rounded-xl bg-secondary/10 p-3 text-secondary">
              <MessageSquare className="h-5 w-5" />
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-white p-5 shadow-sm">
          <p className="text-sm text-muted">Continue sourcing</p>
          <Button asChild className="mt-3 w-full" size="sm">
            <Link href="/products">
              Browse products <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>

      <div id="enquiries">
        <h3 className="mb-4 text-lg font-semibold text-dark-gray">My enquiries</h3>
        <BuyerEnquiriesTable data={enquiries} />
      </div>
    </div>
  );
}
