"use server";

import { cookies } from "next/headers";
import { THEME_COOKIE, type Theme } from "@/lib/theme";

/**
 * Persists the user's theme choice in a cookie (Module 13). Chose a cookie
 * over a `User.theme` column: it needs to be readable in `app/layout.tsx`
 * (a Server Component, before first paint) with zero extra DB round trips
 * on every single page load, and it works identically for the not-yet-
 * logged-in (auth) pages too. Read server-side in `app/layout.tsx`, so the
 * correct theme class is already in the HTML Next.js sends — no
 * flash-of-wrong-theme on load the way a client-only/localStorage
 * approach would have.
 */
export async function setTheme(theme: Theme): Promise<void> {
  cookies().set(THEME_COOKIE, theme, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365, // 1 year
    sameSite: "lax",
  });
}
