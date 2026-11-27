/**
 * Customer-care policy pages.
 *
 * DRAFTS: generic starting points written so the site is complete. RESH
 * must review and replace them with its real terms before launch (and have
 * the privacy policy checked against the Nigeria Data Protection Act 2023).
 * Delivery fees and times are deliberately not stated here — they come from
 * the admin's delivery-zone settings.
 */
export type Policy = {
  slug: string;
  title: string;
  summary: string;
  sections: { heading: string; body: string[] }[];
};

export const policies: Policy[] = [
  {
    slug: "delivery",
    title: "Delivery information",
    summary: "How and where we deliver your RESH order.",
    sections: [
      {
        heading: "Where we deliver",
        body: [
          "RESH ships from Abuja to addresses across Nigeria. Delivery fees and estimated timeframes depend on your location and are shown at checkout before you pay.",
          "International delivery may be available for some destinations — message us on WhatsApp to ask before ordering.",
        ],
      },
      {
        heading: "Dispatch and tracking",
        body: [
          "We dispatch orders after payment is confirmed (or after your order is confirmed, for pay on delivery). When your order ships you'll receive an update with tracking details where available.",
        ],
      },
      {
        heading: "Receiving your order",
        body: [
          "Please make sure someone is available at the delivery address and that your phone number is correct so the rider can reach you. Check your package on arrival and contact us within 48 hours if anything is damaged or missing.",
        ],
      },
    ],
  },
  {
    slug: "returns",
    title: "Returns policy",
    summary: "What to do if something isn't right with your order.",
    sections: [
      {
        heading: "Hygiene and opened products",
        body: [
          "For hygiene reasons, fragrances that have been opened, tested or used cannot be returned unless they arrived faulty.",
        ],
      },
      {
        heading: "Damaged, faulty or incorrect items",
        body: [
          "If your order arrives damaged, leaking, faulty or is not what you ordered, contact us on WhatsApp within 48 hours of delivery with your order reference and photos. We'll arrange a replacement or refund once the issue is confirmed.",
        ],
      },
      {
        heading: "Refunds",
        body: [
          "Approved refunds are made to the original payment method. Bank transfer refunds are sent to the account the payment came from. Processing times depend on your bank or payment provider.",
        ],
      },
    ],
  },
  {
    slug: "privacy",
    title: "Privacy policy",
    summary: "How RESH collects, uses and protects your personal information.",
    sections: [
      {
        heading: "What we collect",
        body: [
          "When you order or create an account we collect your name, email, phone number and delivery address, plus your order history. Payments are processed by our payment partners (Paystack and Flutterwave); RESH never sees or stores your full card details.",
        ],
      },
      {
        heading: "How we use it",
        body: [
          "We use your information to process and deliver orders, provide customer support, prevent fraud and — only if you opt in — send you news and offers. You can unsubscribe at any time.",
        ],
      },
      {
        heading: "Sharing and storage",
        body: [
          "We share only what's necessary with delivery partners and payment providers to fulfil your order. We do not sell your personal data. Data is stored securely with access limited to authorised staff.",
        ],
      },
      {
        heading: "Your rights",
        body: [
          "You can ask to access, correct or delete your personal data by contacting us. We handle requests in line with the Nigeria Data Protection Act 2023.",
        ],
      },
    ],
  },
  {
    slug: "terms",
    title: "Terms & conditions",
    summary: "The terms that apply when you shop with RESH.",
    sections: [
      {
        heading: "Orders",
        body: [
          "An order is confirmed when payment is verified, or when we confirm a pay-on-delivery or bank-transfer order. We may cancel and refund an order if an item becomes unavailable or a pricing error occurs.",
        ],
      },
      {
        heading: "Prices and currency",
        body: [
          "Prices are in Nigerian Naira (NGN) and include applicable taxes unless stated. Any other currency shown is an estimate for convenience only; you are charged in the checkout currency.",
        ],
      },
      {
        heading: "Product information",
        body: [
          "We describe fragrances as accurately as we can, but scent is personal and may develop differently on your skin. Product photos are for illustration.",
        ],
      },
      {
        heading: "Contact",
        body: ["Questions about these terms? Message us on WhatsApp."],
      },
    ],
  },
];

export function getPolicy(slug: string) {
  return policies.find((p) => p.slug === slug) ?? null;
}
