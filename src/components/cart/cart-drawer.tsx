"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PriceDisplay } from "@/components/shared/price-display";
import { apiErrorMessage, PLACEHOLDER_IMAGE } from "@/lib/api/client";
import { createBuyerOrder } from "@/lib/api/orders";
import { useStorefrontUser } from "@/hooks/use-storefront-user";
import { minQuantityOf, useCartStore, type CartItem } from "@/store/cart-store";
import { getOpsPortalUrl } from "@/lib/auth/roles";

/** One total per currency; mixed carts are never summed together (F21). */
function totalsByCurrency(items: CartItem[]): Array<{ currency: string; total: number }> {
  const map = new Map<string, number>();
  for (const item of items) {
    const currency = (item.currency || "USD").toUpperCase();
    map.set(currency, (map.get(currency) ?? 0) + item.price * item.quantity);
  }
  return [...map.entries()].map(([currency, total]) => ({ currency, total }));
}

/** Free typing; the MOQ clamp is applied on blur/Enter, not per keystroke. */
function QuantityInput({ item, onCommit }: { item: CartItem; onCommit: (q: number) => void }) {
  const [draft, setDraft] = useState(String(item.quantity));
  const commit = () => {
    const n = Number(draft);
    const next = Number.isFinite(n) ? Math.max(minQuantityOf(item), Math.floor(n)) : item.quantity;
    setDraft(String(next));
    if (next !== item.quantity) onCommit(next);
  };
  return (
    <input
      type="number"
      inputMode="numeric"
      min={minQuantityOf(item)}
      aria-label={`Quantity for ${item.name}`}
      className="w-14 border-x border-border bg-transparent text-center text-xs font-semibold tabular-nums outline-none [appearance:textfield]"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit();
      }}
    />
  );
}

export function CartDrawer() {
  const { user, portal } = useStorefrontUser();
  const drawerOpen = useCartStore((s) => s.drawerOpen);
  const closeDrawer = useCartStore((s) => s.closeDrawer);
  const items = useCartStore((s) => s.items);
  const removeItem = useCartStore((s) => s.removeItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const clear = useCartStore((s) => s.clear);
  const setLastOrderNumber = useCartStore((s) => s.setLastOrderNumber);
  const lastOrderNumber = useCartStore((s) => s.lastOrderNumber);
  const getPendingKey = useCartStore((s) => s.getPendingKey);

  const [submitting, setSubmitting] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);

  const totals = totalsByCurrency(items);
  const canSend = portal.kind === "ready" && portal.role === "buyer" && Boolean(user);

  const handleOrder = async () => {
    if (!items.length) {
      toast.error("Your cart is empty.");
      return;
    }
    if (!canSend || !user) {
      toast.error(
        portal.kind === "needs-onboarding"
          ? "Please finish setting up your account to send an enquiry."
          : portal.kind === "ready" && portal.role === "seller"
            ? "Enquiries are sent from a buyer account."
            : "Please sign in as a buyer to send an enquiry.",
      );
      return;
    }
    if (submitting) return;

    setSubmitting(true);
    try {
      const res = await createBuyerOrder({
        // Same key on retry/double click until a send succeeds (F41).
        idempotencyKey: getPendingKey(),
        userName: user.name,
        userEmail: user.email,
        userPhone: user.whatsapp,
        userCompany: user.company,
        userCountry: user.country,
        items: items.map((item) => ({
          productId: item.productId,
          productName: item.name,
          productSlug: item.slug,
          productImage: item.image,
          quantity: item.quantity,
        })),
      });
      setLastOrderNumber(res.orderNumber);
      clear();
      closeDrawer();
      setSuccessOpen(true);
    } catch (err) {
      toast.error(apiErrorMessage(err, "Could not send enquiry. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-[130]">
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
              aria-label="Close cart"
              onClick={closeDrawer}
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.3, ease: "easeOut" }}
              role="dialog"
              aria-modal
              aria-labelledby="cart-drawer-title"
              className="absolute inset-y-0 left-0 flex w-full max-w-sm flex-col bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <h2
                  id="cart-drawer-title"
                  className="flex items-center gap-2 text-lg font-bold text-dark-gray"
                >
                  <ShoppingBag className="h-5 w-5 text-primary" />
                  Enquiry cart
                </h2>
                <button
                  type="button"
                  onClick={closeDrawer}
                  className="rounded-full p-1.5 text-muted hover:bg-light-gray"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-4">
                {items.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-muted">
                    <ShoppingBag className="h-10 w-10 text-border" />
                    <p className="text-sm">Your cart is empty.</p>
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {items.map((item) => (
                      <li
                        key={item.productId}
                        className="flex gap-3 rounded-xl border border-border p-3"
                      >
                        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-light-gray">
                          <Image
                            src={item.image || PLACEHOLDER_IMAGE}
                            alt={item.name}
                            fill
                            className="object-cover"
                            sizes="64px"
                          />
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5">
                          <div>
                            <p className="line-clamp-1 text-sm font-semibold text-dark-gray">
                              {item.name}
                            </p>
                            <p className="text-xs text-muted">
                              <PriceDisplay price={item.price} storedCurrency={item.currency} />{" "}
                              / {item.moqUnit}
                            </p>
                            {minQuantityOf(item) > 1 && (
                              <p className="text-[11px] text-muted">
                                Min. order {minQuantityOf(item)} {item.moqUnit}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="inline-flex items-center rounded-lg border border-border">
                              <button
                                type="button"
                                aria-label="Decrease quantity"
                                className="flex h-7 w-7 items-center justify-center text-dark-gray hover:bg-light-gray disabled:opacity-40"
                                disabled={item.quantity <= minQuantityOf(item)}
                                onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <QuantityInput
                                key={item.quantity}
                                item={item}
                                onCommit={(q) => updateQuantity(item.productId, q)}
                              />
                              <button
                                type="button"
                                aria-label="Increase quantity"
                                className="flex h-7 w-7 items-center justify-center text-dark-gray hover:bg-light-gray"
                                onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <button
                              type="button"
                              aria-label="Remove item"
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-red-50 hover:text-red-500"
                              onClick={() => removeItem(item.productId)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {items.length > 0 && (
                <div className="border-t border-border px-5 py-4">
                  <div className="mb-3 flex items-start justify-between text-sm">
                    <span className="font-medium text-muted">
                      Indicative total{totals.length > 1 ? "s" : ""}
                    </span>
                    <span
                      className="flex flex-col items-end text-base font-bold text-dark-gray"
                      data-testid="cart-totals"
                    >
                      {totals.map((t) => (
                        <span key={t.currency}>
                          <PriceDisplay price={t.total} storedCurrency={t.currency} />
                        </span>
                      ))}
                    </span>
                  </div>
                  {totals.length > 1 && (
                    <p className="mb-3 text-xs text-muted">
                      Items are priced in different currencies, so totals are shown per currency.
                    </p>
                  )}
                  {portal.kind === "needs-onboarding" && (
                    <p className="mb-3 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-800">
                      Finish setting up your account to send this enquiry.{" "}
                      <Link href="/onboarding" onClick={closeDrawer} className="font-semibold underline">
                        Complete setup
                      </Link>
                    </p>
                  )}
                  {portal.kind === "ready" && portal.role === "seller" && (
                    <p className="mb-3 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-800">
                      You are signed in as a seller. Enquiries are sent from a buyer account.{" "}
                      <Link href="/sign-up?role=buyer" onClick={closeDrawer} className="font-semibold underline">
                        Request buyer access
                      </Link>
                    </p>
                  )}
                  {portal.kind === "admin" && (
                    <p className="mb-3 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-800">
                      Operations accounts can&apos;t send enquiries.{" "}
                      <a href={getOpsPortalUrl()} className="font-semibold underline">
                        Open operations portal
                      </a>
                    </p>
                  )}
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={closeDrawer}
                      disabled={submitting}
                    >
                      Cancel
                    </Button>
                    <Button
                      className="flex-1"
                      onClick={handleOrder}
                      disabled={submitting || !canSend}
                      data-testid="send-enquiry"
                    >
                      {submitting ? "Sending enquiry…" : "Send enquiry"}
                    </Button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {successOpen && (
        <div className="fixed inset-0 z-[145] flex items-center justify-center p-4">
          <button
            type="button"
            className="absolute inset-0 bg-black/50"
            aria-label="Close"
            onClick={() => setSuccessOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            role="dialog"
            aria-modal
            aria-labelledby="order-success-title"
            className="relative z-10 w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl"
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary-muted text-primary">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 id="order-success-title" className="text-lg font-bold text-dark-gray">
              Enquiry submitted
            </h2>
            <p className="mt-2 text-sm text-muted">
              Our team will review your request and contact you shortly. No payment is taken online.
            </p>
            {lastOrderNumber && (
              <p className="mt-2 text-sm text-muted">
                Enquiry number:{" "}
                <span data-testid="enquiry-number" className="font-semibold text-dark-gray">{lastOrderNumber}</span>
              </p>
            )}
            <div className="mt-5 flex flex-col gap-2">
              <Link
                href="/buyer/enquiries"
                onClick={() => setSuccessOpen(false)}
                className="inline-flex h-10 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-white hover:bg-primary/90"
              >
                View my enquiries
              </Link>
              <Button variant="outline" className="w-full" onClick={() => setSuccessOpen(false)}>
                Continue browsing
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </>
  );
}
