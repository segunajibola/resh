import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/auth-forms";
import { safeNext } from "@/lib/auth";

export const metadata: Metadata = { title: "Create account", robots: { index: false } };

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const next = safeNext((await searchParams).next);
  return (
    <AuthShell eyebrow="Join RESH" title="Create an account" intro="Faster checkout, order tracking and a wishlist that follows you.">
      <RegisterForm next={next} />
    </AuthShell>
  );
}
