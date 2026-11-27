import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { SignOutButton } from "@/components/account/sign-out-button";
import { AccountNav } from "@/components/account/account-nav";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default async function AccountLayout({ children }: LayoutProps<"/account">) {
  const user = await requireUser();
  const firstName = user.fullName?.split(" ")[0];

  return (
    <div className="container-luxe pt-12 pb-24 lg:pt-16">
      <header className="flex flex-wrap items-end justify-between gap-6 border-b border-sand pb-8">
        <div>
          <p className="eyebrow">Your account</p>
          <h1 className="mt-3 text-5xl leading-none">{firstName ? `Hello, ${firstName}` : "Welcome"}</h1>
        </div>
        <SignOutButton />
      </header>
      <div className="mt-10 grid gap-10 lg:grid-cols-[13rem_1fr] lg:gap-16">
        <AccountNav />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
