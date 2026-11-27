/**
 * Next.js Proxy (called "middleware" before Next 16) runs before matching
 * routes render. Here it:
 *   1. refreshes the Supabase auth session cookie, and
 *   2. sends logged-out visitors away from /account and /admin early.
 *
 * This is an OPTIMISTIC check for a smooth UX only. Real authorization lives
 * in (a) requireUser()/requireAdmin() called by every protected page and
 * Server Action, and (b) Row Level Security in Postgres.
 */
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  // Before Supabase is configured (Phase 1–2), let everything through.
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        // Pass refreshed cookies to both the page (request) and the browser (response).
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  // getUser() validates the session with Supabase and refreshes it if needed.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, search } = request.nextUrl;
  const isProtected = pathname.startsWith("/account") || pathname.startsWith("/admin");

  if (!user && isProtected) {
    const login = request.nextUrl.clone();
    login.pathname = "/login";
    login.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(login);
  }

  // Already signed in → no need to see the sign-in / register pages.
  if (user && (pathname === "/login" || pathname === "/register")) {
    const account = request.nextUrl.clone();
    account.pathname = "/account";
    account.search = "";
    return NextResponse.redirect(account);
  }

  return response;
}

export const config = {
  // Routes that use a customer/admin session. Public catalogue pages are
  // excluded so they stay cacheable and fast.
  matcher: ["/account/:path*", "/admin/:path*", "/checkout/:path*", "/login", "/register", "/reset-password", "/auth/:path*"],
};
