import { useEffect, useState } from "react";

import { cn } from "cn";

export function HeroMascot({ className }: { className?: string }) {
  const [waving, setWaving] = useState(false);

  useEffect(() => {
    if (!waving) return;
    const t = window.setTimeout(() => setWaving(false), 500);
    return () => window.clearTimeout(t);
  }, [waving]);

  return (
    <button
      type="button"
      onClick={() => setWaving(true)}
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
          "w-56 rotate-3 transition-transform duration-200 ease-[cubic-bezier(0.4,0,0.2,1)] group-hover:-rotate-3 group-hover:scale-105 lg:w-72 motion-reduce:transition-none motion-reduce:group-hover:rotate-3 motion-reduce:group-hover:scale-100 calm:w-44 calm:rotate-0 calm:transition-none calm:group-hover:rotate-0 calm:group-hover:scale-100",
          waving &&
            "-translate-y-3 -rotate-6 scale-110 calm:translate-y-0 calm:rotate-0 calm:scale-100 motion-reduce:translate-y-0 motion-reduce:rotate-3 motion-reduce:scale-100",
        )}
      />
      {waving && (
        <span
          aria-hidden="true"
          className="absolute top-2 right-2 rounded-full border-2 border-edge bg-join px-3 py-1 text-sm font-bold text-foreground shadow-hard calm:shadow-none"
        >
          Hi there!
        </span>
      )}
    </button>
  );
}
