"use client";

import { LogOut } from "lucide-react";
import { signOut } from "@/lib/actions/auth";
import { clearDeviceWishlist } from "@/lib/client/wishlist";
import { cartActions } from "@/lib/client/cart";

/**
 * Signs out on the server (clears the session cookie) and, first, removes the
 * account's wishlist and bag from this device (they stay saved in the account)
 * so the next person using a shared phone or computer doesn't see them.
 */
export function SignOutButton() {
  return (
    <form action={signOut} onSubmit={() => {
        clearDeviceWishlist();
        cartActions.clearDevice();
      }}>
      <button type="submit" className="inline-flex items-center gap-2 text-xs uppercase tracking-eyebrow hover:text-taupe-deep">
        <LogOut className="size-3.5" strokeWidth={1.5} aria-hidden />
        Sign out
      </button>
    </form>
  );
}
