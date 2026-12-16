import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";

import Emoji from "@/components/Emoji";
import { MILESTONES } from "@/data/milestones";
import { section } from "@/lib/sections";
import { cn } from "@/lib/utils";

export function RoadmapNav({ activeId, countryCode }: { activeId: string; countryCode: string }) {
  const nav = useRef<HTMLElement>(null);
  // phones scroll sideways, bring the current step into view
  useEffect(() => {
    const el = nav.current?.querySelector<HTMLElement>("[aria-current]");
    if (el && nav.current) {
      nav.current.scrollLeft = el.offsetLeft - nav.current.clientWidth / 2 + el.offsetWidth / 2;
    }
  }, [activeId]);

  return (
    <nav
      ref={nav}
      aria-label="Care roadmap"
      className={cn(section("care").field, "overflow-x-auto pb-12 max-[780px]:mask-r-from-85%")}
    >
      <ol className="relative mx-auto grid max-w-page min-w-[780px] grid-cols-7 gap-2 px-6 md:px-12">
        <span
          aria-hidden="true"
          className="absolute inset-x-[calc(100%/14+3rem)] top-[17px] h-[3px] bg-foreground/35"
        />
        {MILESTONES.map((m) => {
          const on = m.id === activeId;
          return (
            <li key={m.id} className="flex justify-center">
              <Link
                to={`${m.path}?country=${countryCode}`}
                aria-current={on ? "step" : undefined}
                className="relative flex flex-col items-center gap-2.5 px-1"
              >
                <span
                  className={cn(
                    "grid size-9 place-items-center rounded-full border-[3px] border-edge text-lg font-extrabold",
                    on ? "bg-foreground text-background" : "bg-card",
                  )}
                >
                  {m.order}
                </span>
                <Emoji icon={m.icon} size={44} />
                <span
                  className={cn(
                    "text-center text-lg font-bold",
                    on && "underline decoration-3 underline-offset-[6px]",
                  )}
                >
                  {m.title}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
