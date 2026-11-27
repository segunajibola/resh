/**
 * WhatsApp click-to-chat link builders.
 *
 * Links use the official format https://wa.me/<number>?text=<message>, where
 * <number> is the international number with digits only (no +, spaces or
 * leading zero). Messages are encoded with encodeURIComponent so characters
 * like &, #, ? and line breaks survive intact.
 */
import { siteConfig } from "@/config/site";

/** Strip everything except digits, e.g. "+234 813-712-3400" → "2348137123400". */
export function normalizeWhatsAppNumber(input: string): string {
  return input.replace(/\D/g, "");
}

export function whatsappLink(message?: string, number: string = siteConfig.whatsappNumber): string {
  const base = `https://wa.me/${normalizeWhatsAppNumber(number)}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

type EnquiryInput = {
  productName: string;
  brand?: string | null;
  size?: string | null;
  url?: string;
};

/** "Hello RESH, I'd like to ask about …" — product page enquiry. */
export function productEnquiryMessage({ productName, brand, size, url }: EnquiryInput): string {
  const lines = [
    "Hello RESH, I'd like to ask about this fragrance:",
    `• ${brand ? `${brand} — ` : ""}${productName}${size ? ` (${size})` : ""}`,
  ];
  if (url) lines.push(url);
  return lines.join("\n");
}

type OrderLine = { productName: string; size?: string | null; quantity: number };

/** Ordering one or more items directly on WhatsApp (product page or cart). */
export function whatsappOrderMessage(items: OrderLine[], orderReference?: string): string {
  const lines = ["Hello RESH, I'd like to order:"];
  for (const item of items) {
    lines.push(`• ${item.quantity} × ${item.productName}${item.size ? ` (${item.size})` : ""}`);
  }
  if (orderReference) lines.push(`Order reference: ${orderReference}`);
  return lines.join("\n");
}
