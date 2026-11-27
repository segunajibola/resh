import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/auth-forms";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

/** Reached from the password-reset email (via /auth/confirm, which signs the user in). */
export default async function ResetPasswordPage() {
  const user = await getCurrentUser();
  return (
    <AuthShell eyebrow="Account" title="Choose a new password">
      {user ? (
        <ResetPasswordForm />
      ) : (
        <div className="flex flex-col items-center gap-4 text-center text-sm text-taupe-deep">
          <p>This reset link has expired or was already used.</p>
          <Link href="/forgot-password" className="text-charcoal underline underline-offset-4">
            Request a new link
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
