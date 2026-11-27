/**
 * Customer account reads. Uses the user-session client, so Row Level
 * Security limits every query to the signed-in customer's own rows.
 */
import "server-only";
import { createClient } from "@/lib/supabase/server";

export type Address = {
  id: string;
  label: string | null;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  country: string;
  postalCode: string | null;
  deliveryInstructions: string | null;
  isDefault: boolean;
};

type AddressRow = {
  id: string;
  label: string | null;
  full_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  country: string;
  postal_code: string | null;
  delivery_instructions: string | null;
  is_default: boolean;
};

const toAddress = (r: AddressRow): Address => ({
  id: r.id,
  label: r.label,
  fullName: r.full_name,
  phone: r.phone,
  line1: r.line1,
  line2: r.line2,
  city: r.city,
  state: r.state,
  country: r.country,
  postalCode: r.postal_code,
  deliveryInstructions: r.delivery_instructions,
  isDefault: r.is_default,
});

export async function getMyAddresses(): Promise<Address[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("addresses")
    .select("*")
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(`[account] addresses: ${error.message}`);
  return (data as AddressRow[]).map(toAddress);
}

export async function getMyAddress(id: string): Promise<Address | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("addresses").select("*").eq("id", id).maybeSingle();
  return data ? toAddress(data as AddressRow) : null;
}

export type OrderSummary = {
  id: string;
  orderNumber: string;
  placedAt: string;
  status: string;
  paymentStatus: string;
  totalMinor: number;
  currency: string;
  itemCount: number;
};

export async function getMyOrders(): Promise<OrderSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select("id, order_number, placed_at, status, payment_status, total, currency, items:order_items ( quantity )")
    .order("placed_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(`[account] orders: ${error.message}`);
  return (
    data as {
      id: string;
      order_number: string;
      placed_at: string;
      status: string;
      payment_status: string;
      total: number;
      currency: string;
      items: { quantity: number }[];
    }[]
  ).map((o) => ({
    id: o.id,
    orderNumber: o.order_number,
    placedAt: o.placed_at,
    status: o.status,
    paymentStatus: o.payment_status,
    totalMinor: Number(o.total),
    currency: o.currency,
    itemCount: o.items.reduce((n, i) => n + i.quantity, 0),
  }));
}
