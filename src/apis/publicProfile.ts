import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/lib/supabase";

type Who = {
  is_verified_professional?: boolean | null;
  identity_mode?: "avatar" | "public" | null;
} | null | undefined;

// The one rule for a public profile page (and a real name on it): the person chose
// "Public name and photo", or is a verified professional, or has a published course.
// Everyone else's profile page is private.
export const hasPublicProfile = (who: Who, teaches: boolean) =>
  !!who && (who.identity_mode === "public" || !!who.is_verified_professional || teaches);

// A thread can show dozens of authors. Their "do they teach?" checks are collected for one tick
// and sent as a single query, instead of one query per author.
let waiting = new Map<string, ((teaches: boolean) => void)[]>();
let timer: ReturnType<typeof setTimeout> | undefined;

async function flush() {
  const batch = waiting;
  waiting = new Map();
  timer = undefined;
  const { data, error } = await supabase
    .from("courses")
    .select("instructor_id")
    .eq("is_published", true)
    .in("instructor_id", [...batch.keys()]);
  const teachers = new Set((data ?? []).map((r) => r.instructor_id as string));
  for (const [id, done] of batch) done.forEach((resolve) => resolve(!error && teachers.has(id)));
}

function teaches(id: string) {
  return new Promise<boolean>((resolve) => {
    waiting.set(id, [...(waiting.get(id) ?? []), resolve]);
    timer ??= setTimeout(flush, 0);
  });
}

export function useHasPublicProfile(id: string | null | undefined, who: Who) {
  const known = hasPublicProfile(who, false);
  const { data: teacher = false } = useQuery({
    queryKey: ["public-profile", "teaches", id],
    queryFn: () => teaches(id!),
    enabled: !!id && !!who && !known,
    staleTime: 10 * 60 * 1000,
  });
  return !!id && hasPublicProfile(who, teacher);
}
