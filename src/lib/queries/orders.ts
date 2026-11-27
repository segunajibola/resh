/**
 * Order reads for customers.
 *  - getOrderForCustomer: signed-in customer's own order (RLS enforced).
 *  - getOrderByToken: guest/confirmation page via the unguessable public
 *    token; uses the service role but returns customer-safe fields only
 *    (no admin notes).
 */
import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/admin";

export type OrderView = {
  id: string;
  orderNumber: string;
  publicToken: string;
  placedAt: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  currency: string;
  subtotal: number;
  discountAmount: number;
  discountCode: string | null;
  deliveryFee: number;
  total: number;
  email: string;
  fullName: string;
  phone: string;
  address: { line1: string; line2: string | null; city: string; state: string };
  deliveryInstructions: string | null;
  deliveryZoneName: string | null;
  tracking: { carrier: string | null; number: string | null; url: string | null };
  items: { id: string; productName: string; brandName: string; variantLabel: string; imageUrl: string | null; unitPrice: number; quantity: number; lineTotal: number; slug: string | null }[];
  history: { status: string | null; paymentStatus: string | null; note: string | null; createdAt: string }[];
};

const ORDER_SELECT = `
  id, order_number, public_token, placed_at, status, payment_status, payment_method, currency,
  subtotal, discount_amount, discount_code, delivery_fee, total,
  email, full_name, phone, address_line1, address_line2, city, state,
  delivery_instructions, delivery_zone_name, tracking_carrier, tracking_number, tracking_url,
  items:order_items ( id, product_name, brand_name, variant_label, image_url, unit_price, quantity, line_total, product:products ( slug ) ),
  history:order_status_history ( status, payment_status, note, created_at )
`;

type Row = {
  id: string;
  order_number: string;
  public_token: string;
  placed_at: string;
  status: string;
  payment_status: string;
  payment_method: string;
  currency: string;
  subtotal: number;
  discount_amount: number;
  discount_code: string | null;
  delivery_fee: number;
  total: number;
  email: string;
  full_name: string;
  phone: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string;
  delivery_instructions: string | null;
  delivery_zone_name: string | null;
  tracking_carrier: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  items: { id: string; product_name: string; brand_name: string; variant_label: string; image_url: string | null; unit_price: number; quantity: number; line_total: number; product: { slug: string } | null }[];
  history: { status: string | null; payment_status: string | null; note: string | null; created_at: string }[];
};

function toView(r: Row): OrderView {
  return {
    id: r.id,
    orderNumber: r.order_number,
    publicToken: r.public_token,
    placedAt: r.placed_at,
    status: r.status,
    paymentStatus: r.payment_status,
    paymentMethod: r.payment_method,
    currency: r.currency,
    subtotal: Number(r.subtotal),
    discountAmount: Number(r.discount_amount),
    discountCode: r.discount_code,
    deliveryFee: Number(r.delivery_fee),
    total: Number(r.total),
    email: r.email,
    fullName: r.full_name,
    phone: r.phone,
    address: { line1: r.address_line1, line2: r.address_line2, city: r.city, state: r.state },
    deliveryInstructions: r.delivery_instructions,
    deliveryZoneName: r.delivery_zone_name,
    tracking: { carrier: r.tracking_carrier, number: r.tracking_number, url: r.tracking_url },
    items: r.items.map((i) => ({
      id: i.id,
      productName: i.product_name,
      brandName: i.brand_name,
      variantLabel: i.variant_label,
      imageUrl: i.image_url,
      unitPrice: Number(i.unit_price),
      quantity: i.quantity,
      lineTotal: Number(i.line_total),
      slug: i.product?.slug ?? null,
    })),
    history: [...r.history]
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((h) => ({ status: h.status, paymentStatus: h.payment_status, note: h.note, createdAt: h.created_at })),
  };
}

export async function getOrderForCustomer(id: string): Promise<OrderView | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("orders").select(ORDER_SELECT).eq("id", id).maybeSingle();
  return data ? toView(data as unknown as Row) : null;
}

export async function getOrderByToken(token: string): Promise<OrderView | null> {
  const { data } = await createServiceClient().from("orders").select(ORDER_SELECT).eq("public_token", token).maybeSingle();
  return data ? toView(data as unknown as Row) : null;
}
