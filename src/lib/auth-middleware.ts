import { createMiddleware } from "@tanstack/react-start";

function hasStoredSession(): boolean {
  try {
    if (typeof window === "undefined") return false;
    const projectRef = new URL(import.meta.env.VITE_SUPABASE_URL as string).hostname.split(".")[0];
    return window.localStorage.getItem(`sb-${projectRef}-auth-token`) !== null;
  } catch {
    // Storage may be unavailable (private mode / sandboxed iframe); fall through.
  }
  return false;
}

// First-party bearer transport; every protected handler revalidates it with Supabase Auth.
export const attachAuth = createMiddleware({ type: "function" }).client(async ({ next }) => {
  // Anonymous visitors have no session: skip loading the Supabase SDK entirely so
  // public pages (homepage) don't download it just to call a public server function.
  if (!hasStoredSession()) return next();
  const { supabase } = await import("@/lib/supabase-client");
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return next({ headers: session ? { Authorization: `Bearer ${session.access_token}` } : {} });
});
