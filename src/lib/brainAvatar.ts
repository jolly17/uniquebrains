// Brain avatar definitions, ported from avatars/avatar.js.
// Key format: brain-<colour 0-7>-<glasses 0-3>-<mood 0-5>-<extra 0-3>

export type BrainAvatarParts = {
  color: number;
  glasses: number;
  mood: number;
  extra: number;
};

export const PALETTES = [
  { name: "Original", a: "#ff5fa2", b: "#ffc72c" },
  { name: "Ocean", a: "#4cc3ff", b: "#2fc9a8" },
  { name: "Sunset", a: "#ff8a3d", b: "#ff5f7a" },
  { name: "Meadow", a: "#5fcf8b", b: "#c4e35a" },
  { name: "Berry", a: "#8a63ff", b: "#ff8fd0" },
  { name: "Sky", a: "#8ccfff", b: "#c3b3ff" },
  { name: "Peach", a: "#ffb3c7", b: "#ffc65c" },
  { name: "Mint", a: "#96e3bd", b: "#8ccfff" },
] as const;

export const GLASSES = ["no glasses", "round glasses", "square glasses", "sunglasses"] as const;
export const MOODS = ["happy", "calm", "curious", "sleepy", "excited", "shy"] as const;
export const EXTRAS = ["nothing extra", "headphones", "a bow", "a flower"] as const;

export const BRAIN_INK = "#6b1f2a";
export const LOBE_ANGLES = [98, 125, 152, 180, 208, 235, 262] as const;

const KEY_RE = /^brain-([0-7])-([0-3])-([0-5])-([0-3])$/;

export const PRESETS = [
  "brain-0-1-0-0",
  "brain-1-0-1-1",
  "brain-2-2-2-0",
  "brain-3-1-4-2",
  "brain-4-0-0-3",
  "brain-5-3-5-0",
  "brain-6-1-1-1",
  "brain-7-2-3-0",
  "brain-0-0-4-3",
  "brain-1-1-2-2",
  "brain-2-3-0-1",
  "brain-3-0-5-0",
  "brain-4-2-1-2",
  "brain-5-1-3-3",
  "brain-6-0-0-0",
  "brain-7-1-4-1",
] as const;

export const DEFAULT_AVATAR_KEY = PRESETS[0];

export function parseBrainAvatar(key?: string | null): BrainAvatarParts | null {
  const m = KEY_RE.exec(key || "");
  if (!m) return null;
  return {
    color: Number(m[1]),
    glasses: Number(m[2]),
    mood: Number(m[3]),
    extra: Number(m[4]),
  };
}

export function buildBrainAvatar(parts: BrainAvatarParts): string {
  return `brain-${parts.color}-${parts.glasses}-${parts.mood}-${parts.extra}`;
}

export function isValidBrainAvatar(key?: string | null): boolean {
  return KEY_RE.test(key || "");
}

export function randomBrainAvatar(): string {
  const r = (n: number) => Math.floor(Math.random() * n);
  return buildBrainAvatar({ color: r(8), glasses: r(4), mood: r(6), extra: r(4) });
}

export function brainAvatarAlt(key?: string | null): string {
  const o = parseBrainAvatar(key) ?? parseBrainAvatar(DEFAULT_AVATAR_KEY)!;
  return `Brain avatar, ${PALETTES[o.color].name.toLowerCase()} colours, ${GLASSES[o.glasses]}, looking ${MOODS[o.mood]}, ${EXTRAS[o.extra]}`;
}
