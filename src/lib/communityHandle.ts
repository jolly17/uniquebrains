import words from "@/data/username-words.json";

// Substrings that must never appear when an adjective and noun are joined without a hyphen
// (e.g. Steady-Kettle -> steadykettle). Checked case-insensitively on the joined string.
const JOINED_BLOCKLIST = [
  "anal",
  "anus",
  "arse",
  "ass",
  "balls",
  "bastard",
  "bitch",
  "bloody",
  "boob",
  "butt",
  "clit",
  "cock",
  "coon",
  "crap",
  "cum",
  "cunt",
  "damn",
  "dick",
  "dildo",
  "dyke",
  "fag",
  "fanny",
  "fuck",
  "goddamn",
  "hell",
  "homo",
  "jerk",
  "jizz",
  "kike",
  "knob",
  "labia",
  "lust",
  "muff",
  "nazi",
  "nigga",
  "nigger",
  "penis",
  "piss",
  "poop",
  "porn",
  "prick",
  "pube",
  "pussy",
  "queer",
  "rape",
  "rectum",
  "retard",
  "scrotum",
  "sex",
  "shit",
  "slut",
  "smegma",
  "spunk",
  "suck",
  "tits",
  "turd",
  "twat",
  "vagina",
  "wank",
  "whore",
] as const;

const HANDLE_RE = /^[A-Za-z0-9][A-Za-z0-9-]{1,58}[A-Za-z0-9]$/;

export function isSafeJoinedHandle(adj: string, noun: string): boolean {
  const joined = `${adj}${noun}`.toLowerCase();
  return !JOINED_BLOCKLIST.some((word) => joined.includes(word));
}

export function isValidHandleFormat(handle: string): boolean {
  return HANDLE_RE.test(handle.trim());
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateCommunityHandle(): string {
  for (let i = 0; i < 40; i++) {
    const adj = pick(words.adjectives);
    const noun = pick(words.nouns);
    if (isSafeJoinedHandle(adj, noun)) return `${adj}-${noun}`;
  }
  return `${pick(words.adjectives)}-${pick(words.nouns)}`;
}

export function generateFallbackThreeWordHandle(): string {
  for (let i = 0; i < 40; i++) {
    const adj1 = pick(words.adjectives);
    const adj2 = pick(words.adjectives);
    const noun = pick(words.nouns);
    if (isSafeJoinedHandle(adj1, adj2) && isSafeJoinedHandle(adj2, noun)) {
      return `${adj1}-${adj2}-${noun}`;
    }
  }
  return `${pick(words.adjectives)}-${pick(words.nouns)}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export function getHandleCooldownEnd(handleChangedAt?: string | null): Date | null {
  if (!handleChangedAt) return null;
  const changed = new Date(handleChangedAt);
  if (Number.isNaN(changed.getTime())) return null;
  const next = new Date(changed.getTime() + 90 * 24 * 60 * 60 * 1000);
  return next.getTime() > Date.now() ? next : null;
}

export function formatIdentityDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
