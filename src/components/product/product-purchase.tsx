"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Price } from "@/components/store/price";
import { WishlistButton } from "@/components/store/wishlist-button";
import { cartActions, MAX_LINE_QTY, type CartLine } from "@/lib/client/cart";
import type { WishlistItem } from "@/lib/client/wishlist";
import { productEnquiryMessage, whatsappLink, whatsappOrderMessage } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

type Line = Omit<CartLine, "quantity">;
type Variant = Line & { compareAtMinor: number | null };

type Props = {
  variants: Variant[];
  defaultVariantId: string;
  wishlistItem: WishlistItem;
  productUrl: string;
};

const LOW_STOCK = 5;

function StockStatus({ stock }: { stock: number }) {
  const [dot, text] =
    stock <= 0
      ? ["bg-danger", "Sold out"]
      : stock <= LOW_STOCK
        ? ["bg-warning", `Only ${stock} left`]
        : ["bg-success", "In stock"];
  return (
    <p className="flex items-center gap-2 text-xs" aria-live="polite">
      <span className={cn("size-1.5 rounded-full", dot)} aria-hidden />
      {text}
    </p>
  );
}

/**
 * Size selection, price, stock, quantity and purchase buttons.
 * Changing the size updates price and availability immediately.
 */
export function ProductPurchase({ variants, defaultVariantId, wishlistItem, productUrl }: Props) {
  const router = useRouter();
  const [variantId, setVariantId] = useState(defaultVariantId);
  const [qty, setQty] = useState(1);
  const variant = variants.find((v) => v.variantId === variantId) ?? variants[0];
  const fixed = variants.length === 1;
  const soldOut = variant.stock <= 0;
  const max = Math.max(1, Math.min(MAX_LINE_QTY, variant.stock));

  function selectVariant(id: string) {
    setVariantId(id);
    const next = variants.find((v) => v.variantId === id)!;
    setQty((q) => Math.max(1, Math.min(q, next.stock, MAX_LINE_QTY)));
  }

  function addToBag() {
    const added = cartActions.add(variant, qty);
    if (added === 0) {
      toast.error("You already have the maximum available quantity in your bag.");
      return false;
    }
    if (added < qty) toast(`Only ${added} more available — added ${added} to your bag.`);
    else toast.success(`${variant.name}${fixed ? "" : ` (${variant.size})`} added to your bag`);
    return true;
  }

  const orderMsg = whatsappOrderMessage([{ productName: `${variant.brand} ${variant.name}`, size: variant.size, quantity: qty }]);
  const enquiryMsg = productEnquiryMessage({ productName: variant.name, brand: variant.brand, size: variant.size, url: productUrl });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <Price amountMinor={variant.priceMinor} compareAtMinor={variant.compareAtMinor} className="text-2xl" />
        <StockStatus stock={variant.stock} />
      </div>

      {fixed ? (
        <p className="text-sm">
          <span className="text-taupe-deep">Size:</span> {variant.size}
        </p>
      ) : (
        <fieldset>
          <legend className="mb-3 text-[0.6875rem] uppercase tracking-eyebrow">
            Size <span className="ml-2 normal-case tracking-normal text-taupe-deep">{variant.size}</span>
          </legend>
          <div className="flex flex-wrap gap-2" role="radiogroup">
            {variants.map((v) => {
              const selected = v.variantId === variantId;
              return (
                <button
                  key={v.variantId}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => selectVariant(v.variantId)}
                  className={cn(
                    "relative min-w-20 border px-4 py-3 text-sm transition-colors duration-300",
                    selected ? "border-charcoal bg-charcoal text-ivory" : "border-sand hover:border-charcoal",
                    v.stock <= 0 && !selected && "text-taupe-deep line-through decoration-taupe",
                  )}
                >
                  {v.size}
                  {v.stock <= 0 && <span className="sr-only"> (sold out)</span>}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="flex gap-3">
        <div className="flex h-12 items-center border border-sand" role="group" aria-label="Quantity">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            disabled={qty <= 1 || soldOut}
            aria-label="Decrease quantity"
            className="inline-flex size-12 items-center justify-center hover:bg-cream disabled:opacity-40"
          >
            <Minus className="size-3.5" aria-hidden />
          </button>
          <span className="w-8 text-center text-sm tabular-nums" aria-live="polite">
            {qty}
          </span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(max, q + 1))}
            disabled={qty >= max || soldOut}
            aria-label="Increase quantity"
            className="inline-flex size-12 items-center justify-center hover:bg-cream disabled:opacity-40"
          >
            <Plus className="size-3.5" aria-hidden />
          </button>
        </div>
        <Button type="button" variant="luxe" size="xl" className="flex-1 px-4" disabled={soldOut} onClick={() => addToBag() && cartActions.open()}>
          {soldOut ? "Sold out" : "Add to bag"}
        </Button>
        <WishlistButton item={wishlistItem} variant="button" />
      </div>

      {/* Buy now: add to the bag and go straight to checkout. */}
      <Button
        type="button"
        variant="luxe-outline"
        size="xl"
        disabled={soldOut}
        onClick={() => {
          if (addToBag()) router.push("/checkout");
        }}
      >
        Buy now
      </Button>

      <div className="grid gap-2 sm:grid-cols-2">
        <Button asChild variant="outline" size="xl" className="rounded-none border-whatsapp-deep/40 text-xs hover:bg-whatsapp/10">
          <a href={whatsappLink(orderMsg)} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="size-4 text-whatsapp-deep" strokeWidth={1.5} aria-hidden />
            Order on WhatsApp
          </a>
        </Button>
        <Button asChild variant="ghost" size="xl" className="rounded-none text-xs">
          <a href={whatsappLink(enquiryMsg)} target="_blank" rel="noopener noreferrer">
            Ask a question
          </a>
        </Button>
      </div>
    </div>
  );
}
