import {
  BookOpen,
  Compass,
  HeartHandshake,
  MessageCircleHeart,
  Sparkles,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";

import { cn } from "cn";

const PILLAR_REACTION: Record<
  string,
  {
    label: string;
    bg: string;
    tilt: string;
    icons: [typeof Users, typeof Users, typeof Users];
    positions: [string, string, string];
  }
> = {
  community: {
    label: "Ask & connect!",
    bg: "bg-community",
    tilt: "-translate-y-2 -rotate-6 scale-105",
    icons: [MessageCircleHeart, Users, HeartHandshake],
    positions: ["-top-3 -left-5 -rotate-12", "top-8 -right-6 rotate-12", "bottom-3 -left-4 rotate-6"],
  },
  care: {
    label: "Explore care!",
    bg: "bg-care",
    tilt: "-translate-y-2 rotate-3 scale-105",
    icons: [Compass, HeartHandshake, Sparkles],
    positions: ["-top-4 right-2 rotate-12", "top-14 -left-6 -rotate-12", "bottom-2 -right-4 rotate-6"],
  },
  courses: {
    label: "Learn together!",
    bg: "bg-courses",
    tilt: "-translate-y-2 rotate-6 scale-105",
    icons: [BookOpen, Sparkles, Users],
    positions: ["top-2 -left-6 -rotate-6", "-top-3 -right-4 rotate-12", "bottom-6 -right-5 -rotate-12"],
  },
};

const CLICK_REACTIONS = [
  { label: "Pop!", tilt: "-translate-y-3 -rotate-6 scale-110" },
  { label: "Wheee!", tilt: "-translate-y-2 rotate-6 scale-110" },
  { label: "You got this!", tilt: "-translate-y-3 -rotate-3 scale-105" },
];

export function HeroMascot({
  className,
  activePillar,
}: {
  className?: string;
  activePillar?: string | null;
}) {
  const [popped, setPopped] = useState(false);
  const [clickCount, setClickCount] = useState(0);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!popped) return;
    const t = window.setTimeout(() => setPopped(false), 1400);
    return () => window.clearTimeout(t);
  }, [popped, clickCount]);

  const reaction = activePillar ? PILLAR_REACTION[activePillar] : null;
  const clickState = CLICK_REACTIONS[clickCount % CLICK_REACTIONS.length];
  const showPill = popped || hovered || !!reaction;
  const pillText = popped ? clickState.label : reaction ? reaction.label : "Hi! Every brain is welcome";

  return (
    <button
      type="button"
      onClick={() => {
        setClickCount((c) => c + 1);
        setPopped(true);
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-label="Say hi to the UniqueBrains mascot"
      className={cn(
        "group relative cursor-pointer justify-self-center rounded-3xl bg-transparent p-2 focus-visible:ring-2 focus-visible:ring-ring focus-mode:hidden",
        className,
      )}
    >
      {Object.entries(PILLAR_REACTION).map(([id, cfg]) =>
        cfg.icons.map((Icon, idx) => {
          const on = activePillar === id;
          return (
            <span
              key={`${id}-${idx}`}
              aria-hidden="true"
              style={{ transitionDelay: `${idx * 40}ms` }}
              className={cn(
                "pointer-events-none absolute z-10 inline-flex rounded-2xl border-2 border-edge p-2 text-foreground shadow-sm transition-all duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] calm:hidden focus-mode:hidden motion-reduce:hidden",
                cfg.bg,
                cfg.positions[idx],
                on ? "scale-100 opacity-100" : "scale-50 opacity-0",
              )}
            >
              <Icon className="size-4" />
            </span>
          );
        }),
      )}
      <span className="inline-block animate-mascot-bob">
        <img
          src="/Uniquebrains-mascot.png"
          alt=""
          className={cn(
            "w-56 rotate-3 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-translate-y-1.5 group-hover:-rotate-3 group-hover:scale-105 lg:w-72 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 motion-reduce:group-hover:rotate-3 motion-reduce:group-hover:scale-100 calm:w-44 calm:rotate-0 calm:transition-none calm:group-hover:translate-y-0 calm:group-hover:rotate-0 calm:group-hover:scale-100",
            reaction &&
              cn(
                reaction.tilt,
                "calm:translate-y-0 calm:rotate-0 calm:scale-100 motion-reduce:translate-y-0 motion-reduce:rotate-3 motion-reduce:scale-100",
              ),
            popped &&
              cn(
                clickState.tilt,
                "calm:translate-y-0 calm:rotate-0 calm:scale-100 motion-reduce:translate-y-0 motion-reduce:rotate-3 motion-reduce:scale-100",
              ),
          )}
        />
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -top-2 left-1/2 z-20 -translate-x-1/2 rounded-full border-2 border-edge px-3 py-1 text-sm font-bold whitespace-nowrap text-foreground shadow-sm transition-all duration-200 ease-out calm:shadow-none motion-reduce:transition-none",
          reaction ? reaction.bg : "bg-join",
          showPill ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0",
        )}
      >
        {pillText}
      </span>
    </button>
  );
}
