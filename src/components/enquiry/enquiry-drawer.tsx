"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Check, ClipboardList, Copy, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PriceDisplay } from "@/components/shared/price-display";
import { PriceTermBadge } from "@/components/shared/price-term-badge";
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon";
import { EnquiryCarton } from "@/components/enquiry/enquiry-carton";
import { WHATSAPP_BUTTON, WHATSAPP_GLYPH } from "@/components/enquiry/product-enquiry-actions";
import { QuantityStepper } from "@/components/enquiry/quantity-stepper";
import { useWhatsApp } from "@/hooks/use-whatsapp";
import { logWhatsAppEnquiry } from "@/lib/api/enquiries";
import { PLACEHOLDER_IMAGE } from "@/lib/api/client";
import { PRICE_TERM, PRICE_UNIT } from "@/lib/price-basis";
import { buildEnquiryMessage, enquiryReference, whatsappLink } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import { minQuantityOf, useCartStore, type CartItem } from "@/store/cart-store";

type Step = "list" | "review" | "sent";

export function EnquiryDrawer() {
  const open = useCartStore((s) => s.drawerOpen);
  const close = useCartStore((s) => s.closeDrawer);
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => close(), [pathname, close]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    const opener = document.activeElement;
    panelRef.current?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, [open, close]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[130] overflow-hidden [perspective:1600px]">
          <motion.button
            type="button"
            tabIndex={-1}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/50"
            aria-label="Close enquiry"
            onClick={close}
          />
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            // Swings open from its right edge, like a container door
            initial={reduceMotion ? { opacity: 0 } : { rotateY: 85, opacity: 0 }}
            animate={reduceMotion ? { opacity: 1 } : { rotateY: 0, opacity: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { rotateY: 85, opacity: 0 }}
            transition={{ type: "tween", duration: 0.35, ease: "easeOut" }}
            style={{ transformOrigin: "right center" }}
            role="dialog"
            aria-modal
            aria-labelledby="enquiry-title"
            className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-2xl outline-none"
          >
            <EnquiryPanel onClose={close} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/** Mounted each time the drawer opens, so it always starts at the first step. */
function EnquiryPanel({ onClose }: { onClose: () => void }) {
  const direct = useCartStore((s) => s.direct);
  const list = useCartStore((s) => s.items);
  const details = useCartStore((s) => s.details);
  const getPendingKey = useCartStore((s) => s.getPendingKey);
  const pendingKey = useCartStore((s) => s.pendingKey);
  const clear = useCartStore((s) => s.clear);
  const { number, greeting, showPrices } = useWhatsApp();
  const [step, setStep] = useState<Step>(direct ? "review" : "list");

  const items = direct ? [direct] : list;

  // The key is created when the message is first shown and after every edit
  useEffect(() => {
    if (step !== "list" && !pendingKey) getPendingKey();
  }, [step, pendingKey, getPendingKey]);

  const message = pendingKey
    ? buildEnquiryMessage({
        greeting,
        lines: items,
        details,
        reference: enquiryReference(pendingKey),
        showPrices,
        siteUrl: window.location.origin,
      })
    : "";
  const href = message ? whatsappLink(number, message) : undefined;

  // The link itself opens WhatsApp; the log must never delay or block it
  const onOpenWhatsApp = () => {
    if (!pendingKey) return;
    void logWhatsAppEnquiry({
      reference: enquiryReference(pendingKey),
      idempotencyKey: pendingKey,
      name: details.name.trim() || undefined,
      company: details.company.trim() || undefined,
      deliverTo: details.deliverTo.trim() || undefined,
      note: details.note.trim() || undefined,
      items: items.map(({ productId, quantity }) => ({ productId, quantity })),
    }).catch(() => undefined);
    setStep("sent");
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      toast.success("Message copied");
    } catch {
      toast.error("Could not copy the message. Please select and copy it.");
    }
  };

  const openButton = (label: string) => (
    <Button asChild size="lg" className={cn("w-full px-4", WHATSAPP_BUTTON)}>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onOpenWhatsApp}
        data-testid="open-whatsapp"
      >
        <WhatsAppIcon className={cn("h-5 w-5", WHATSAPP_GLYPH)} />
        {label}
      </a>
    </Button>
  );

  const title =
    step === "list"
      ? "Enquiry list"
      : step === "review"
        ? "Review your enquiry"
        : "Did you send it?";

  return (
    <>
      <div className="flex items-center gap-2 bg-secondary px-5 py-4 text-white">
        {step === "review" && !direct && (
          <button
            type="button"
            onClick={() => setStep("list")}
            className="-ml-2 rounded-full p-2 text-white hover:bg-white/15"
            aria-label="Back to enquiry list"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        )}
        <h2 id="enquiry-title" className="flex-1 text-lg font-bold">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="-mr-2 rounded-full p-2 text-white hover:bg-white/15"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {step === "list" && (
        <>
          <div className="flex-1 overflow-y-auto px-5 pb-4">
            {items.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                <ClipboardList className="h-10 w-10 text-muted" />
                <p className="text-sm text-muted">
                  Your enquiry list is empty. Add products, then send them to us in
                  one WhatsApp message.
                </p>
                <Button asChild variant="outline" onClick={onClose}>
                  <Link href="/products">Browse products</Link>
                </Button>
              </div>
            ) : (
              <>
                <EnquiryCarton items={items} className="-mx-5 mb-4" />
                <ItemList items={items} removable />
              </>
            )}
          </div>
          {items.length > 0 && (
            <div className="space-y-3 border-t border-border px-5 py-4">
              <p className="text-xs text-muted">
                {items.length} product{items.length === 1 ? "" : "s"}. Guide prices are{" "}
                {PRICE_TERM} per {PRICE_UNIT}. We confirm the total in your quote.
              </p>
              <Button
                size="lg"
                className={cn("w-full px-4", WHATSAPP_BUTTON)}
                onClick={() => setStep("review")}
                data-testid="review-enquiry"
              >
                Review enquiry
              </Button>
            </div>
          )}
        </>
      )}

      {step === "review" && (
        <>
          <div className="flex-1 space-y-6 overflow-y-auto px-5 pb-4">
            <EnquiryCarton items={items} className="-mx-5 mb-4" />
            {direct && <ItemList items={[direct]} />}
            <DetailsForm />
            <section>
              <h3 className="mb-2 text-sm font-semibold text-dark-gray">
                Your WhatsApp message
              </h3>
              <div className="rounded-xl bg-[#ECE5DD] p-3">
                <p
                  className="whitespace-pre-wrap break-words rounded-lg rounded-tr-none bg-[#DCF8C6] px-3 py-2 text-sm leading-relaxed text-[#111B21] shadow-sm"
                  data-testid="enquiry-message"
                >
                  {message}
                </p>
              </div>
            </section>
          </div>
          <div className="space-y-3 border-t border-border px-5 py-4">
            {openButton("Open WhatsApp")}
            <p className="text-center text-xs text-muted">
              WhatsApp opens with this message. Press send there to reach us.
            </p>
          </div>
        </>
      )}

      {step === "sent" && (
        <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-5 pb-6">
          <EnquiryCarton
            items={items}
            packed
            label={pendingKey ? enquiryReference(pendingKey) : undefined}
            className="-mx-5 mb-3 shrink-0"
          />
          <p className="text-sm text-dark-gray">
            We receive your enquiry once you press send in WhatsApp. Our team replies
            there with your quote.
          </p>
          <p className="text-sm text-muted">
            Your reference is{" "}
            <span className="font-semibold text-dark-gray" data-testid="enquiry-number">
              {pendingKey ? enquiryReference(pendingKey) : ""}
            </span>
          </p>
          <Button
            size="lg"
            className="mt-2 w-full bg-secondary px-4 shadow-none hover:bg-secondary/90 hover:shadow-none"
            onClick={() => {
              if (!direct) clear();
              onClose();
              toast.success("Thank you. We will reply on WhatsApp.");
            }}
            data-testid="confirm-sent"
          >
            <Check className="h-5 w-5" />
            {direct ? "Yes, I sent it" : "Yes, clear my list"}
          </Button>
          {openButton("Open WhatsApp again")}
          <Button
            size="lg"
            variant="outline"
            className="w-full px-4 text-[#00702F]"
            onClick={() => void copy()}
          >
            <Copy className="h-4 w-4" />
            Copy message
          </Button>
          <button
            type="button"
            onClick={() => setStep("review")}
            className="mx-auto mt-1 p-2 text-sm font-medium text-muted underline underline-offset-2 hover:text-dark-gray"
          >
            Change something first
          </button>
        </div>
      )}
    </>
  );
}

function ItemList({ items, removable }: { items: CartItem[]; removable?: boolean }) {
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li
          key={item.productId}
          className="flex gap-3 rounded-xl border border-border p-3"
        >
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-light-gray">
            <Image
              src={item.image || PLACEHOLDER_IMAGE}
              alt=""
              fill
              className="object-cover"
              sizes="64px"
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-sm font-semibold text-dark-gray">
              {item.name}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              <PriceTermBadge className="mr-1" />
              <PriceDisplay price={item.price} storedCurrency={item.currency} />/
              {PRICE_UNIT}
            </p>
            <p className="text-xs text-muted">
              Minimum order {minQuantityOf(item)} {item.moqUnit}
            </p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <QuantityStepper
                value={item.quantity}
                min={minQuantityOf(item)}
                unit={item.moqUnit}
                label={item.name}
                onChange={(q) => updateQuantity(item.productId, q)}
              />
              {removable && (
                <button
                  type="button"
                  aria-label={`Remove ${item.name}`}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-red-50 hover:text-red-600"
                  onClick={() => removeItem(item.productId)}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

const DETAIL_FIELDS = [
  { key: "name", label: "Name", autoComplete: "name", maxLength: 120 },
  { key: "company", label: "Company", autoComplete: "organization", maxLength: 160 },
  {
    key: "deliverTo",
    label: "Deliver to (city or port)",
    autoComplete: "off",
    maxLength: 160,
  },
] as const;

function DetailsForm() {
  const details = useCartStore((s) => s.details);
  const setDetails = useCartStore((s) => s.setDetails);
  return (
    <section>
      <h3 className="text-sm font-semibold text-dark-gray">
        Your details <span className="font-normal text-muted">(optional)</span>
      </h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {DETAIL_FIELDS.map((f) => (
          <div
            key={f.key}
            className={cn("space-y-1.5", f.key === "deliverTo" && "sm:col-span-2")}
          >
            <Label htmlFor={`enq-${f.key}`}>{f.label}</Label>
            <Input
              id={`enq-${f.key}`}
              autoComplete={f.autoComplete}
              maxLength={f.maxLength}
              value={details[f.key]}
              onChange={(e) => setDetails({ [f.key]: e.target.value })}
            />
          </div>
        ))}
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="enq-note">Note</Label>
          <Textarea
            id="enq-note"
            rows={2}
            maxLength={1000}
            value={details.note}
            onChange={(e) => setDetails({ note: e.target.value })}
          />
        </div>
      </div>
    </section>
  );
}
