"use client";

import { LogOut } from "lucide-react";
import { signOut } from "@/lib/actions/auth";
import { clearDeviceWishlist } from "@/lib/client/wishlist";

/**
 * Signs out on the server (clears the session cookie) and, first, removes the
 * account's wishlist copy from this device so the next person using a shared
 * phone or computer doesn't see it.
 */
export function SignOutButton() {
  return (
    <form action={signOut} onSubmit={clearDeviceWishlist}>
      <button type="submit" className="inline-flex items-center gap-2 text-xs uppercase tracking-eyebrow hover:text-taupe-deep">
        <LogOut className="size-3.5" strokeWidth={1.5} aria-hidden />
        Sign out
      </button>
    </form>
  );
}
