"use client";

import {
  BuyerEnquiriesTable,
  useBuyerEnquiries,
} from "@/components/dashboard/buyer-enquiries";

export default function MyEnquiriesPage() {
  const enquiries = useBuyerEnquiries();
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-dark-gray">My enquiries</h2>
      <p className="text-sm text-muted">
        WhatsApp enquiries you opened while signed in, and earlier enquiries. Open
        one to see its items and our team&apos;s reply.
      </p>
      <BuyerEnquiriesTable data={enquiries} />
    </div>
  );
}
