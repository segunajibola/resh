import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { TrackForm } from "@/components/orders/track-form";

export const metadata: Metadata = { title: "Track your order", description: "Check the status of your RESH order." };

export default function TrackPage() {
  return (
    <AuthShell eyebrow="Order status" title="Track your order" intro="Enter your order number and the email you used at checkout.">
      <TrackForm />
    </AuthShell>
  );
}
