import { cn } from "cn";
import { useId } from "react";

import {
  BRAIN_INK,
  DEFAULT_AVATAR_KEY,
  LOBE_ANGLES,
  PALETTES,
  brainAvatarAlt,
  parseBrainAvatar,
} from "@/lib/brainAvatar";

const SIZES = {
  xs: "size-7 border-2",
  sm: "size-11 border-2",
  md: "size-16 border-2",
  lg: "size-28 border-[3px]",
  xl: "size-40 border-[3px]",
} as const;

export type BrainAvatarSize = keyof typeof SIZES;

function Hemisphere({
  color,
  side,
  clipId,
}: {
  color: string;
  side: "l" | "r";
  clipId: string;
}) {
  return (
    <g clipPath={`url(#${clipId})`}>
      {LOBE_ANGLES.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        let x = 100 + 56 * Math.cos(rad);
        const y = 100 - 48 * Math.sin(rad);
        if (side === "r") x = 200 - x;
        return <circle key={deg} cx={x.toFixed(1)} cy={y.toFixed(1)} r={29} fill={color} />;
      })}
      <ellipse cx={100} cy={100} rx={62} ry={56} fill={color} />
    </g>
  );
}

function Eyes({ mood, a, b }: { mood: number; a: string; b: string }) {
  const L = 78;
  const R = 122;
  const Y = 100;

  const whites = (r: number) => (
    <>
      <circle cx={L} cy={Y} r={r} fill="#fff" />
      <circle cx={R} cy={Y} r={r} fill="#fff" />
    </>
  );

  const pupils = (dx: number, dy: number, r: number, hl: number) => (
    <>
      <circle cx={L + dx} cy={Y + dy} r={r} fill={BRAIN_INK} />
      <circle cx={R + dx} cy={Y + dy} r={r} fill={BRAIN_INK} />
      <circle cx={L + dx - 2} cy={Y + dy - 2.5} r={hl} fill="#fff" />
      <circle cx={R + dx - 2} cy={Y + dy - 2.5} r={hl} fill="#fff" />
    </>
  );

  const strokeProps = {
    stroke: BRAIN_INK,
    strokeWidth: 4,
    strokeLinecap: "round" as const,
    fill: "none",
  };

  switch (mood) {
    case 0:
      return (
        <>
          {whites(11)}
          {pupils(0, 1, 6.5, 2)}
          <path d="M86 121 Q100 127 114 121 Q108 140 100 140 Q92 140 86 121 Z" fill={BRAIN_INK} />
          <path
            d="M91 122.5 Q100 126 109 122.5 L108 128 Q100 130 92 128 Z"
            fill="#fff"
          />
        </>
      );
    case 1:
      return (
        <>
          <path d="M67 102 Q78 113 89 102" {...strokeProps} />
          <path d="M111 102 Q122 113 133 102" {...strokeProps} />
          <path d="M90 124 Q100 133 110 124" {...strokeProps} />
        </>
      );
    case 2:
      return (
        <>
          {whites(11)}
          {pupils(3, -3, 6.5, 2)}
          <path d="M111 80 Q122 71 134 79" {...strokeProps} />
          <path d="M67 84 Q78 80 89 84" {...strokeProps} />
          <circle cx={100} cy={128} r={5.5} fill={BRAIN_INK} />
        </>
      );
    case 3:
      return (
        <>
          {whites(11)}
          {pupils(0, 3, 5.5, 1.6)}
          <path d="M67 100 A11 11 0 0 1 89 100 Z" fill={a} />
          <path d="M111 100 A11 11 0 0 1 133 100 Z" fill={b} />
          <path d="M67 100 L89 100" {...strokeProps} />
          <path d="M111 100 L133 100" {...strokeProps} />
          <path d="M93 126 Q100 130 107 126" {...strokeProps} />
          <path
            d="M142 58 h14 l-14 14 h14"
            stroke="rgba(0,0,0,.4)"
            strokeWidth={3.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </>
      );
    case 4:
      return (
        <>
          {whites(13)}
          {pupils(0, 1, 8.5, 2.6)}
          <path d="M82 120 Q100 129 118 120 Q112 148 100 148 Q88 148 82 120 Z" fill={BRAIN_INK} />
          <ellipse cx={100} cy={141} rx={7} ry={4} fill="#ff6b8a" />
          <path d="M46 52 l3 -8 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 z" fill="#fff" />
          <path d="M152 46 l2.5 -6 l2.5 6 l6 2.5 l-6 2.5 l-2.5 6 l-2.5 -6 l-6 -2.5 z" fill="#fff" />
        </>
      );
    default:
      return (
        <>
          {whites(11)}
          {pupils(-4, 3, 6.5, 2)}
          <path d="M92 125 Q100 131 108 125" {...strokeProps} />
          <circle cx={62} cy={119} r={9} fill="#ff5f9a" opacity={0.55} />
          <circle cx={138} cy={119} r={9} fill="#ff5f9a" opacity={0.55} />
        </>
      );
  }
}

function Glasses({ glasses }: { glasses: number }) {
  if (glasses === 1) {
    return (
      <g fill="none" stroke="#2f8fd8" strokeWidth={4}>
        <circle cx={78} cy={100} r={15} />
        <circle cx={122} cy={100} r={15} />
        <path d="M93 98 Q100 94 107 98" strokeLinecap="round" />
      </g>
    );
  }
  if (glasses === 2) {
    return (
      <g fill="none" stroke="#5b4bc4" strokeWidth={4}>
        <rect x={62} y={86} width={31} height={26} rx={8} />
        <rect x={107} y={86} width={31} height={26} rx={8} />
        <path d="M93 96 L107 96" strokeLinecap="round" />
      </g>
    );
  }
  if (glasses === 3) {
    return (
      <g>
        <rect x={61} y={86} width={33} height={26} rx={10} fill="#1f2a44" />
        <rect x={106} y={86} width={33} height={26} rx={10} fill="#1f2a44" />
        <path d="M94 96 L106 96" stroke="#1f2a44" strokeWidth={4} strokeLinecap="round" />
        <path
          d="M67 93 L76 93 M112 93 L121 93"
          stroke="#fff"
          strokeOpacity={0.55}
          strokeWidth={3}
          strokeLinecap="round"
        />
      </g>
    );
  }
  return null;
}

function Extra({ extra }: { extra: number }) {
  if (extra === 1) {
    return (
      <>
        <path
          d="M26 92 C26 12 174 12 174 92"
          fill="none"
          stroke="#2d3b59"
          strokeWidth={9}
          strokeLinecap="round"
        />
        <rect x={10} y={78} width={22} height={42} rx={10} fill="#f58a2c" />
        <rect x={168} y={78} width={22} height={42} rx={10} fill="#f58a2c" />
        <rect x={16} y={86} width={8} height={26} rx={4} fill="#2d3b59" opacity={0.35} />
        <rect x={176} y={86} width={8} height={26} rx={4} fill="#2d3b59" opacity={0.35} />
      </>
    );
  }
  if (extra === 2) {
    return (
      <g transform="translate(62 38) rotate(-16)">
        <path d="M0 0 L-20 -11 L-20 11 Z" fill="#ff4f7b" />
        <path d="M0 0 L20 -11 L20 11 Z" fill="#ff4f7b" />
        <circle r={6.5} fill="#d92f5f" />
      </g>
    );
  }
  if (extra === 3) {
    return (
      <g transform="translate(140 40)">
        {[0, 72, 144, 216, 288].map((ang) => (
          <circle
            key={ang}
            cx={0}
            cy={-9}
            r={7.5}
            fill="#fff"
            stroke="rgba(0,0,0,.12)"
            strokeWidth={1.5}
            transform={`rotate(${ang})`}
          />
        ))}
        <circle r={6} fill="#ffc72c" />
      </g>
    );
  }
  return null;
}

export function BrainAvatar({
  avatarKey,
  size = "md",
  bare = false,
  decorative = false,
  className,
}: {
  avatarKey?: string | null;
  size?: BrainAvatarSize;
  bare?: boolean;
  decorative?: boolean;
  className?: string;
}) {
  const uid = useId();
  const clipL = `${uid}-l`;
  const clipR = `${uid}-r`;
  const parts = parseBrainAvatar(avatarKey) ?? parseBrainAvatar(DEFAULT_AVATAR_KEY)!;
  const pal = PALETTES[parts.color];
  const label = brainAvatarAlt(avatarKey);

  const svg = (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="6 6 188 188"
      role={decorative ? undefined : "img"}
      aria-hidden={decorative || undefined}
      className={bare ? cn("size-full", className) : "size-[92%]"}
    >
      {!decorative && <title>{label}</title>}
      <defs>
        <clipPath id={clipL}>
          <rect x={0} y={0} width={100} height={200} />
        </clipPath>
        <clipPath id={clipR}>
          <rect x={100} y={0} width={100} height={200} />
        </clipPath>
      </defs>
      <Hemisphere color={pal.a} side="l" clipId={clipL} />
      <Hemisphere color={pal.b} side="r" clipId={clipR} />
      <path
        d="M100 30 Q95 100 100 172"
        fill="none"
        stroke="rgba(0,0,0,.14)"
        strokeWidth={3}
        strokeLinecap="round"
      />
      <path
        d="M44 80 q14 -12 28 -3 M36 108 q16 -12 32 -2 M50 138 q16 -10 30 2"
        fill="none"
        stroke="rgba(0,0,0,.2)"
        strokeWidth={4}
        strokeLinecap="round"
      />
      <path
        d="M156 80 q-14 -12 -28 -3 M164 108 q-16 -12 -32 -2 M150 138 q-16 -10 -30 2"
        fill="none"
        stroke="rgba(0,0,0,.2)"
        strokeWidth={4}
        strokeLinecap="round"
      />
      <circle cx={56} cy={60} r={3} fill="#fff" opacity={0.55} />
      <circle cx={144} cy={60} r={3} fill="#fff" opacity={0.55} />
      <circle cx={70} cy={156} r={2.5} fill="#fff" opacity={0.55} />
      <circle cx={132} cy={158} r={2.5} fill="#fff" opacity={0.55} />
      <circle cx={62} cy={122} r={6} fill="#ff5f9a" opacity={0.35} />
      <circle cx={138} cy={122} r={6} fill="#ff5f9a" opacity={0.35} />
      <Eyes mood={parts.mood} a={pal.a} b={pal.b} />
      <Glasses glasses={parts.glasses} />
      <Extra extra={parts.extra} />
    </svg>
  );

  if (bare) return svg;

  return (
    <div
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-full border-edge bg-join",
        SIZES[size],
        className,
      )}
    >
      {svg}
    </div>
  );
}
