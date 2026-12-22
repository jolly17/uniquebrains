import { useEffect, useState } from "react";

import { cn } from "cn";

export function HeroMascot({ className }: { className?: string }) {
  const [popped, setPopped] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!popped) return;
    const t = window.setTimeout(() => setPopped(false), 1400);
    return () => window.clearTimeout(t);
  }, [popped]);

  const showPill = popped || hovered;

  return (
    <button
      type="button"
      onClick={() => setPopped(true)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-label="Say hi to the UniqueBrains mascot"
      className={cn(
        "group relative cursor-pointer justify-self-center rounded-3xl bg-transparent p-2 focus-visible:ring-2 focus-visible:ring-ring focus-mode:hidden",
        className,
      )}
    >
      <img
        src="/Uniquebrains-mascot.png"
        alt=""
        className={cn(
          "w-56 rotate-3 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-translate-y-1.5 group-hover:-rotate-3 group-hover:scale-105 lg:w-72 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 motion-reduce:group-hover:rotate-3 motion-reduce:group-hover:scale-100 calm:w-44 calm:rotate-0 calm:transition-none calm:group-hover:translate-y-0 calm:group-hover:rotate-0 calm:group-hover:scale-100",
          popped &&
            "-translate-y-3 -rotate-6 scale-110 calm:translate-y-0 calm:rotate-0 calm:scale-100 motion-reduce:translate-y-0 motion-reduce:rotate-3 motion-reduce:scale-100",
        )}
      />
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-1 right-1 rounded-full border-2 border-edge bg-join px-3 py-1 text-sm font-bold whitespace-nowrap text-foreground shadow-hard transition-all duration-200 ease-out calm:shadow-none motion-reduce:transition-none",
          showPill ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0",
        )}
      >
        {popped ? "Pop!" : "Hi! Every brain is welcome"}
      </span>
    </button>
  );
}
