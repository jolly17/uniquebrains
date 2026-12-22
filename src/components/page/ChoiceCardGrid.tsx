import type { IconifyIcon } from "@iconify/react";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

import Emoji from "@/components/Emoji";
import { cn } from "cn";

export type ChoiceCard = {
  id: string;
  icon: IconifyIcon;
  headline: string;
  blurb: string;
  action: string;
  to: string;
  field: string;
};

// three-up row of coloured choice cards used on the home and professionals pages
export function ChoiceCardGrid({
  heading,
  choices,
  onSelect,
  onHoverChange,
  className,
}: {
  heading?: string;
  choices: ChoiceCard[];
  onSelect?: (choice: ChoiceCard) => void;
  onHoverChange?: (id: string | null) => void;
  className?: string;
}) {
  return (
    <>
      {heading && (
        <h2 className="relative mt-7 mb-4 text-2xl font-bold tracking-tight sm:text-3xl">
          {heading}
        </h2>
      )}
      <ul className={cn("relative m-0 grid list-none gap-5 p-0 md:grid-cols-3", className)}>
        {choices.map((c, i) => (
          <li
            key={c.id}
            style={{ animationDelay: `${i * 70}ms` }}
            className="animate-hero-card-pop"
          >
            <Link
              to={c.to}
              data-slot="choice"
              onClick={() => onSelect?.(c)}
              onMouseEnter={() => onHoverChange?.(c.id)}
              onMouseLeave={() => onHoverChange?.(null)}
              onFocus={() => onHoverChange?.(c.id)}
              onBlur={() => onHoverChange?.(null)}
              className={cn(
                "group flex h-full flex-col gap-2 rounded-3xl border border-edge/20 p-6 text-foreground shadow-[0_4px_16px_rgb(0_0_0/0.06)] transition-[transform,box-shadow,background-color] duration-150 ease-[cubic-bezier(0.4,0,0.2,1)] hover:-translate-y-1 hover:shadow-[0_14px_30px_rgb(0_0_0/0.11)] active:translate-y-[2px] active:rotate-0 active:shadow-none md:p-7 motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:hover:rotate-0 motion-reduce:active:translate-y-0 calm:border-border calm:shadow-none calm:transition-none calm:hover:translate-y-0 calm:hover:rotate-0 calm:hover:shadow-none calm:active:translate-y-0 focus-mode:border-border focus-mode:shadow-none focus-mode:transition-none focus-mode:hover:translate-y-0 focus-mode:hover:rotate-0 focus-mode:hover:shadow-none focus-mode:active:translate-y-0",
                i % 2 === 0 ? "hover:-rotate-1" : "hover:rotate-1",
                c.field,
              )}
            >
              <span className="inline-flex size-14 items-center justify-center rounded-2xl border border-edge/10 bg-card/85 shadow-xs focus-mode:hidden">
                <Emoji icon={c.icon} size={40} />
              </span>
              <strong className="mt-2 text-3xl leading-tight font-extrabold md:text-4xl">
                {c.headline}
              </strong>{" "}
              <span className="grow text-lg leading-relaxed">{c.blurb}</span>{" "}
              <span className="mt-3 inline-flex w-fit items-center gap-1 rounded-full border border-border/80 bg-card/90 px-4 py-1.5 text-sm font-bold text-foreground no-underline shadow-xs transition-colors group-hover:bg-card">
                <span>{c.action}</span>
                <ChevronRight
                  className="size-4 transition-transform duration-150 group-hover:translate-x-1 motion-reduce:transform-none calm:transform-none focus-mode:transform-none"
                  aria-hidden="true"
                />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
