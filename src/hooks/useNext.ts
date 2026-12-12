import { useLocation, useSearchParams } from "react-router-dom";

import { safeNext } from "@/lib/auth";

// where to go after signing in
export function useNext() {
  const [params] = useSearchParams();
  const state = useLocation().state as { from?: string } | null;
  const next = safeNext(params.get("next") || params.get("redirect") || state?.from);
  // carries it over to the other auth page
  const withNext = (path: string) => (next ? `${path}?next=${encodeURIComponent(next)}` : path);
  return { next, withNext };
}
