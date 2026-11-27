import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/auth-forms";
import { safeNext } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNext(params.next);
  const notice = params.error === "link" ? "That link is invalid or has expired. Please try again." : undefined;
  return (
    <AuthShell eyebrow="Welcome back" title="Sign in" intro="Track orders, save addresses and keep your wishlist across devices.">
      <LoginForm next={next} notice={notice} />
    </AuthShell>
  );
}
