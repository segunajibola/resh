"use client";

import Link from "next/link";
import { Minus, Plus, ShoppingBag, X } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/store/smart-image";
import { cartActions, cartDrawer, MAX_LINE_QTY, useCart } from "@/lib/client/cart";
import { formatMoney } from "@/lib/money";
import { whatsappLink, whatsappOrderMessage } from "@/lib/whatsapp";

/**
 * Slide-out shopping bag. Mounted once in the store layout and opened from
 * the header or any "Add to bag" button.
 *
 * Leads to the full bag page and checkout; customers can also send the whole
 * bag as a WhatsApp order.
 */
export function CartDrawer() {
  const open = cartDrawer.useValue();
  const { lines, count, subtotalMinor } = useCart();

  const orderMessage = whatsappOrderMessage(
    lines.map((l) => ({ productName: `${l.brand} ${l.name}`, size: l.size, quantity: l.quantity })),
  );

  return (
    <Sheet open={open} onOpenChange={cartDrawer.set}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-full gap-0 rounded-none border-sand bg-ivory p-0 sm:max-w-md"
      >
        <div className="flex items-center justify-between border-b border-sand px-6 py-5">
          <SheetTitle className="font-serif text-2xl font-normal">
            Your bag {count > 0 && <span className="text-base text-taupe-deep">({count})</span>}
          </SheetTitle>
          <button
            type="button"
            onClick={() => cartDrawer.set(false)}
            aria-label="Close bag"
            className="inline-flex size-10 items-center justify-center hover:opacity-60"
          >
            <X className="size-5" strokeWidth={1.5} aria-hidden />
          </button>
        </div>
        <SheetDescription className="sr-only">Items in your shopping bag</SheetDescription>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6 text-center">
            <ShoppingBag className="size-10 text-taupe" strokeWidth={1} aria-hidden />
            <p className="font-serif text-2xl">Your bag is empty</p>
            <p className="max-w-xs text-sm text-taupe-deep">Discover perfume oils, mists and sprays chosen for character.</p>
            <Button asChild variant="luxe" size="xl" className="mt-2">
              <Link href="/shop" onClick={() => cartDrawer.set(false)}>
                Continue shopping
              </Link>
            </Button>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-sand overflow-y-auto px-6">
              {lines.map((line) => {
                const max = Math.min(MAX_LINE_QTY, line.stock);
                return (
                  <li key={line.variantId} className="flex gap-4 py-5">
                    <Link
                      href={`/products/${line.slug}`}
                      onClick={() => cartDrawer.set(false)}
                      className="relative aspect-4/5 w-20 shrink-0 overflow-hidden bg-cream"
                    >
                      <SmartImage src={line.image} alt={line.name} fill sizes="80px" className="object-cover" />
                    </Link>
                    <div className="flex flex-1 flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[0.625rem] uppercase tracking-eyebrow text-taupe-deep">{line.brand}</p>
                          <p className="font-serif text-lg leading-tight">{line.name}</p>
                          <p className="mt-0.5 text-xs text-taupe-deep">Size: {line.size}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => cartActions.remove(line.variantId)}
                          aria-label={`Remove ${line.name} ${line.size} from bag`}
                          className="-mt-1 -mr-2 inline-flex size-8 items-center justify-center text-taupe-deep hover:text-charcoal"
                        >
                          <X className="size-4" strokeWidth={1.5} aria-hidden />
                        </button>
                      </div>
                      <div className="mt-auto flex items-center justify-between pt-3">
                        <div className="flex items-center border border-sand">
                          <button
                            type="button"
                            onClick={() => cartActions.setQuantity(line.variantId, line.quantity - 1)}
                            aria-label={`Decrease quantity of ${line.name}`}
                            className="inline-flex size-8 items-center justify-center hover:bg-cream"
                          >
                            <Minus className="size-3" aria-hidden />
                          </button>
                          <span className="w-8 text-center text-sm tabular-nums" aria-live="polite">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => cartActions.setQuantity(line.variantId, line.quantity + 1)}
                            disabled={line.quantity >= max}
                            aria-label={`Increase quantity of ${line.name}`}
                            className="inline-flex size-8 items-center justify-center hover:bg-cream disabled:opacity-40"
                          >
                            <Plus className="size-3" aria-hidden />
                          </button>
                        </div>
                        <p className="text-sm tabular-nums">{formatMoney(line.priceMinor * line.quantity)}</p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-sand bg-cream/60 px-6 py-6">
              <div className="flex items-baseline justify-between">
                <span className="text-[0.6875rem] uppercase tracking-eyebrow">Subtotal</span>
                <span className="font-serif text-2xl tabular-nums">{formatMoney(subtotalMinor)}</span>
              </div>
              <p className="mt-2 text-xs text-taupe-deep">
                Delivery and any discount codes are calculated at checkout. Prices and stock are confirmed when you order.
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                <Button asChild variant="luxe" size="xl" className="w-full">
                  <Link href="/checkout" onClick={() => cartDrawer.set(false)}>
                    Checkout
                  </Link>
                </Button>
                <Button asChild variant="luxe-outline" size="xl" className="w-full">
                  <Link href="/cart" onClick={() => cartDrawer.set(false)}>
                    View bag
                  </Link>
                </Button>
                <a
                  href={whatsappLink(orderMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 text-center text-xs underline underline-offset-4 hover:text-taupe-deep"
                >
                  Or order on WhatsApp
                </a>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
