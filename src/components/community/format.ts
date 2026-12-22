const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto", style: "short" });
const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["week", 604_800],
  ["day", 86_400],
  ["hour", 3600],
  ["minute", 60],
];

export function timeAgo(iso: string) {
  const secs = (new Date(iso).getTime() - Date.now()) / 1000;
  const [unit, size] = STEPS.find(([, s]) => Math.abs(secs) >= s) ?? ["minute", 60];
  return Math.abs(secs) < 60 ? "just now" : rtf.format(Math.round(secs / size), unit);
}

export const isNew = (iso: string) => Date.now() - new Date(iso).getTime() < 48 * 3600 * 1000;

export type AuthorProfile = {
  first_name?: string | null;
  last_name?: string | null;
  community_handle?: string | null;
  avatar_key?: string | null;
  identity_mode?: "avatar" | "public" | null;
  public_name?: string | null;
  public_photo_url?: string | null;
  is_verified_professional?: boolean | null;
} | null | undefined;

export const authorName = (anonymous: boolean | undefined, p?: AuthorProfile) => {
  if (anonymous) return "Anonymous";
  if (!p) return "Deleted member";
  const fullName = `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim();
  if (p.is_verified_professional && p.identity_mode === "public") {
    return p.public_name?.trim() || fullName || p.community_handle?.trim() || "Deleted member";
  }
  return p.community_handle?.trim() || fullName || "Deleted member";
};
