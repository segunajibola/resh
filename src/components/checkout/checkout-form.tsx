"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AlertCircle, Lock, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/store/smart-image";
import { FormField, inputClass } from "@/components/forms/form-field";
import { FormMessage } from "@/components/forms/form-message";
import { DiscountField } from "@/components/cart/discount-field";
import { OrderTotals } from "@/components/cart/order-totals";
import { useCartQuote, useHydrated } from "@/components/cart/use-cart-quote";
import { placeOrder } from "@/lib/actions/checkout";
import { cartActions } from "@/lib/client/cart";
import { checkoutActions, useCheckoutState } from "@/lib/client/checkout";
import { ISSUE_MESSAGES } from "@/lib/checkout/types";
import { PAYMENT_METHODS, type PaymentMethod } from "@/lib/payments/methods";
import { NIGERIAN_STATES } from "@/config/nigeria";
import type { Address } from "@/lib/queries/account";
import { formatMoney } from "@/lib/money";
import { whatsappLink, whatsappOrderMessage } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

type Props = {
  user: { email: string; fullName: string; phone: string } | null;
  addresses: Address[];
  methods: PaymentMethod[];
  internationalShipping: boolean;
};

type Fields = {
  fullName: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  deliveryInstructions: string;
};

function fromAddress(a: Address | undefined, user: Props["user"]): Fields {
  return {
    fullName: a?.fullName ?? user?.fullName ?? "",
    email: user?.email ?? "",
    phone: a?.phone ?? user?.phone ?? "",
    addressLine1: a?.line1 ?? "",
    addressLine2: a?.line2 ?? "",
    city: a?.city ?? "",
    state: a?.state ?? "",
    deliveryInstructions: a?.deliveryInstructions ?? "",
  };
}

export function CheckoutForm({ user, addresses, methods, internationalShipping }: Props) {
  const router = useRouter();
  const hydrated = useHydrated();
  const defaultAddress = addresses.find((a) => a.isDefault) ?? addresses[0];
  const [addressId, setAddressId] = useState<string>(defaultAddress?.id ?? "new");
  const [f, setF] = useState<Fields>(() => fromAddress(defaultAddress, user));
  const [saveAddress, setSaveAddress] = useState(Boolean(user) && addresses.length === 0);
  const [method, setMethod] = useState<PaymentMethod | "">("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { discountCode } = useCheckoutState();
  const { lines, quote, error: quoteError, loading } = useCartQuote({ discountCode, state: f.state, email: f.email });

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((prev) => ({ ...prev, [k]: e.target.value }));

  if (!hydrated) return <div className="h-[40rem] animate-pulse bg-cream/60" aria-busy aria-label="Loading checkout" />;

  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-center gap-5 border-y border-sand py-24 text-center">
        <ShoppingBag className="size-10 text-taupe" strokeWidth={1} aria-hidden />
        <p className="font-serif text-3xl">Your bag is empty</p>
        <Button asChild variant="luxe" size="xl">
          <Link href="/shop">Continue shopping</Link>
        </Button>
      </div>
    );
  }

  const podAllowed = Boolean(quote?.delivery.allowsPayOnDelivery);
  const methodUsable = (m: PaymentMethod) => m !== "pay_on_delivery" || podAllowed;
  const usableMethods = methods.filter(methodUsable);
  const selected = method && methodUsable(method) ? method : usableMethods.length === 1 ? usableMethods[0] : "";
  const issues = quote?.issues ?? [];
  const noZone = quote?.delivery.error === "no_zone";
  const whatsappHref = whatsappLink(
    whatsappOrderMessage(lines.map((l) => ({ productName: `${l.brand} ${l.name}`, size: l.size, quantity: l.quantity }))),
  );

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setErrors({});
    if (!selected) {
      setErrors({ paymentMethod: "Please choose how you'd like to pay." });
      return;
    }
    startTransition(async () => {
      const res = await placeOrder({
        idempotencyKey: checkoutActions.idempotencyKey(),
        ...f,
        addressLine2: f.addressLine2 || undefined,
        deliveryInstructions: f.deliveryInstructions || undefined,
        paymentMethod: selected,
        discountCode: discountCode || undefined,
        saveAddress: Boolean(user) && addressId === "new" && saveAddress,
        items: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
      });
      if (res.ok) {
        cartActions.clear();
        checkoutActions.reset();
        router.push(`/order/${res.token}?placed=1`);
        return;
      }
      setFormError(res.error);
      setErrors(res.fieldErrors ?? {});
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-12 lg:grid-cols-[1fr_26rem] lg:gap-16">
      <div className="flex flex-col gap-12">
        {formError && <FormMessage state={{ status: "error", message: formError }} />}

        <fieldset className="flex flex-col gap-5">
          <legend className="mb-5 font-serif text-3xl">Contact</legend>
          {!user && (
            <p className="-mt-2 text-sm text-taupe-deep">
              Have an account?{" "}
              <Link href="/login?next=/checkout" className="text-charcoal underline underline-offset-4">
                Sign in
              </Link>{" "}
              for faster checkout — or continue as a guest.
            </p>
          )}
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Full name" name="fullName" autoComplete="name" required value={f.fullName} onChange={set("fullName")} error={errors.fullName} className="sm:col-span-2" />
            <FormField
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={f.email}
              onChange={set("email")}
              readOnly={Boolean(user)}
              hint={user ? "Your account email — order updates go here." : "We'll send your order confirmation here."}
              error={errors.email}
            />
            <FormField label="Phone" name="phone" type="tel" autoComplete="tel" required value={f.phone} onChange={set("phone")} hint="The rider will call this number." error={errors.phone} />
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-5">
          <legend className="mb-5 font-serif text-3xl">Delivery</legend>

          {addresses.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Saved addresses">
              {addresses.map((a) => (
                <label
                  key={a.id}
                  className={cn("flex cursor-pointer gap-3 border p-4 text-sm transition-colors", addressId === a.id ? "border-charcoal" : "border-sand hover:border-taupe")}
                >
                  <input
                    type="radio"
                    name="savedAddress"
                    checked={addressId === a.id}
                    onChange={() => {
                      setAddressId(a.id);
                      setF((prev) => ({ ...fromAddress(a, user), email: prev.email }));
                    }}
                    className="mt-1 accent-charcoal"
                  />
                  <span>
                    <span className="block text-[0.6875rem] uppercase tracking-eyebrow">{a.label || "Saved address"}</span>
                    <span className="mt-1 block text-taupe-deep">
                      {a.line1}, {a.city}, {a.state}
                    </span>
                  </span>
                </label>
              ))}
              <label className={cn("flex cursor-pointer items-center gap-3 border p-4 text-sm", addressId === "new" ? "border-charcoal" : "border-sand hover:border-taupe")}>
                <input
                  type="radio"
                  name="savedAddress"
                  checked={addressId === "new"}
                  onChange={() => {
                    setAddressId("new");
                    setF((prev) => ({ ...fromAddress(undefined, user), email: prev.email, fullName: prev.fullName, phone: prev.phone }));
                  }}
                  className="accent-charcoal"
                />
                Use a new address
              </label>
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Street address" name="addressLine1" autoComplete="address-line1" required value={f.addressLine1} onChange={set("addressLine1")} error={errors.addressLine1} className="sm:col-span-2" />
            <FormField label="Apartment, estate, landmark (optional)" name="addressLine2" autoComplete="address-line2" value={f.addressLine2} onChange={set("addressLine2")} className="sm:col-span-2" />
            <FormField label="City / town" name="city" autoComplete="address-level2" required value={f.city} onChange={set("city")} error={errors.city} />
            <div className="flex flex-col gap-1.5">
              <label htmlFor="co-state" className="text-xs font-medium tracking-wide">
                State
              </label>
              <select id="co-state" required value={f.state} onChange={set("state")} aria-invalid={errors.state ? true : undefined} className={inputClass}>
                <option value="" disabled>
                  Choose a state
                </option>
                {NIGERIAN_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              {errors.state && <p className="text-xs text-danger">{errors.state}</p>}
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-xs font-medium tracking-wide">Country</span>
              <p className="flex h-12 items-center border border-sand bg-cream/50 px-3.5 text-sm">Nigeria</p>
              {!internationalShipping && (
                <p className="text-xs text-taupe-deep">
                  Outside Nigeria?{" "}
                  <a href={whatsappLink("Hello RESH, I'd like to ask about international delivery.")} target="_blank" rel="noopener noreferrer" className="underline">
                    Ask us on WhatsApp
                  </a>{" "}
                  about international delivery.
                </p>
              )}
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label htmlFor="co-instructions" className="text-xs font-medium tracking-wide">
                Delivery instructions (optional)
              </label>
              <textarea id="co-instructions" rows={3} maxLength={500} value={f.deliveryInstructions} onChange={set("deliveryInstructions")} className={`${inputClass} h-auto py-3`} placeholder="Gate code, best time to call, nearest landmark…" />
            </div>
            {user && addressId === "new" && (
              <label className="flex items-center gap-3 text-sm sm:col-span-2">
                <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} className="size-4 accent-charcoal" />
                Save this address to my account
              </label>
            )}
          </div>
          {noZone && (
            <p role="alert" className="text-sm text-danger">
              We don&apos;t deliver to {f.state} through the website yet.{" "}
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="underline">
                Order on WhatsApp
              </a>{" "}
              and we&apos;ll arrange it.
            </p>
          )}
        </fieldset>

        <fieldset>
          <legend className="mb-5 font-serif text-3xl">Payment</legend>
          {methods.length === 0 ? (
            <div className="flex flex-col gap-4 bg-cream/60 p-6 text-sm">
              <p>Online payment is being set up. You can place this order on WhatsApp right now — we&apos;ll confirm it and arrange payment with you.</p>
              <Button asChild variant="luxe" size="xl" className="self-start">
                <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                  Order on WhatsApp
                </a>
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-3" role="radiogroup" aria-label="Payment method" aria-describedby={errors.paymentMethod ? "pm-error" : undefined}>
              {methods.map((m) => {
                const usable = methodUsable(m);
                return (
                  <label
                    key={m}
                    className={cn(
                      "flex gap-4 border p-5 text-sm transition-colors",
                      !usable ? "cursor-not-allowed opacity-60" : "cursor-pointer",
                      selected === m ? "border-charcoal" : "border-sand hover:border-taupe",
                    )}
                  >
                    <input type="radio" name="paymentMethod" value={m} disabled={!usable} checked={selected === m} onChange={() => setMethod(m)} className="mt-1 accent-charcoal" />
                    <span>
                      <span className="block font-medium">{PAYMENT_METHODS[m].label}</span>
                      <span className="mt-1 block text-taupe-deep">
                        {usable
                          ? PAYMENT_METHODS[m].description
                          : f.state
                            ? `Not available for delivery to ${f.state}.`
                            : "Choose your state to see if this is available."}
                      </span>
                    </span>
                  </label>
                );
              })}
              {errors.paymentMethod && (
                <p id="pm-error" className="text-xs text-danger">
                  {errors.paymentMethod}
                </p>
              )}
              <p className="mt-2 text-xs text-taupe-deep">
                More payment options (card, bank transfer) are coming soon. You can also{" "}
                <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="underline">
                  order on WhatsApp
                </a>
                .
              </p>
            </div>
          )}
        </fieldset>
      </div>

      <aside aria-label="Order summary" className="lg:sticky lg:top-28 lg:self-start">
        <div className="flex flex-col gap-6 bg-cream/60 p-6 sm:p-8">
          <div className="flex items-baseline justify-between">
            <h2 className="font-serif text-3xl">Your order</h2>
            <Link href="/cart" className="text-xs underline underline-offset-4">
              Edit bag
            </Link>
          </div>
          <ul className="flex flex-col gap-4">
            {lines.map((l) => {
              const q = quote?.lines.find((x) => x.variantId === l.variantId);
              const issue = issues.find((i) => i.variantId === l.variantId);
              return (
                <li key={l.variantId} className="flex gap-3">
                  <div className="relative aspect-4/5 w-14 shrink-0 overflow-hidden bg-cream">
                    <SmartImage src={l.image} alt="" fill sizes="56px" className="object-cover" />
                    <span className="absolute -top-0 -right-0 flex size-5 items-center justify-center bg-charcoal text-[0.625rem] text-ivory">{l.quantity}</span>
                  </div>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="truncate">{l.name}</p>
                    <p className="text-xs text-taupe-deep">
                      {l.brand} · {l.size}
                    </p>
                    {issue && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-danger">
                        <AlertCircle className="size-3" aria-hidden />
                        {ISSUE_MESSAGES[issue.code](issue.available)}
                      </p>
                    )}
                  </div>
                  <p className="text-sm tabular-nums">{formatMoney(q?.lineTotal ?? l.priceMinor * l.quantity)}</p>
                </li>
              );
            })}
          </ul>
          <DiscountField code={discountCode} quote={quote} />
          {errors.discountCode && <p className="-mt-4 text-xs text-danger">{errors.discountCode}</p>}
          <div aria-live="polite" aria-busy={loading} className={loading ? "opacity-60" : undefined}>
            {quote ? <OrderTotals quote={quote} deliveryHint={f.state ? undefined : "Choose your state"} /> : <p className="text-sm text-taupe-deep">{quoteError ?? "Calculating…"}</p>}
          </div>
          {issues.length > 0 ? (
            <Button asChild variant="luxe" size="xl">
              <Link href="/cart">Review your bag</Link>
            </Button>
          ) : (
            <Button type="submit" variant="luxe" size="xl" disabled={pending || loading || !quote || methods.length === 0 || noZone}>
              <Lock className="size-3.5" strokeWidth={1.75} aria-hidden />
              {pending ? "Placing order…" : quote ? `Place order · ${formatMoney(quote.total)}` : "Place order"}
            </Button>
          )}
          <p className="text-center text-xs text-taupe-deep">
            By placing your order you agree to our{" "}
            <Link href="/policies/terms" className="underline">
              terms
            </Link>{" "}
            and{" "}
            <Link href="/policies/returns" className="underline">
              returns policy
            </Link>
            .
          </p>
        </div>
      </aside>
    </form>
  );
}
