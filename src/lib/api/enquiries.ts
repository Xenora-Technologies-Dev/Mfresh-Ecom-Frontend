import { api } from "./client";

export interface WhatsAppEnquiryInput {
  reference: string;
  idempotencyKey: string;
  name?: string;
  company?: string;
  deliverTo?: string;
  note?: string;
  items: { productId: string; quantity: number }[];
}

/** Records in Admin that the buyer opened this enquiry in WhatsApp. */
export function logWhatsAppEnquiry(data: WhatsAppEnquiryInput) {
  return api<{ reference: string }>("/public/enquiries/whatsapp", {
    method: "POST",
    body: JSON.stringify(data),
    // Finishes even if the phone switches to WhatsApp straight away
    keepalive: true,
  });
}
