import type { IconifyIcon } from "@iconify/react";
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
  className,
}: {
  heading?: string;
  choices: ChoiceCard[];
  onSelect?: (choice: ChoiceCard) => void;
  className?: string;
}) {
  return (
    <>
      {heading && (
        <h2 className="relative mt-14 mb-5 text-3xl font-bold tracking-tight">{heading}</h2>
      )}
      <ul className={cn("relative m-0 grid list-none gap-5 p-0 md:grid-cols-3", className)}>
        {choices.map((c, i) => (
          <li
            key={c.id}
            style={{ animationDelay: `${i * 70}ms` }}
            className="animate-hero-card-pop"
          >
            {/* data-slot opts out of the global link underline, so only the action line is underlined */}
            <Link
              to={c.to}
              data-slot="choice"
              onClick={() => onSelect?.(c)}
              className={cn(
                "group flex h-full flex-col gap-2 rounded-3xl border-2 border-edge p-6 text-foreground shadow-hard transition-[transform,box-shadow,background-color] duration-150 ease-[cubic-bezier(0.4,0,0.2,1)] hover:-translate-y-1 active:translate-x-[3px] active:translate-y-[3px] active:rotate-0 active:shadow-none md:p-7 motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:hover:rotate-0 motion-reduce:active:translate-x-0 motion-reduce:active:translate-y-0 calm:transition-none calm:hover:translate-y-0 calm:hover:rotate-0 calm:active:translate-x-0 calm:active:translate-y-0 focus-mode:transition-none focus-mode:hover:translate-y-0 focus-mode:hover:rotate-0 focus-mode:active:translate-x-0 focus-mode:active:translate-y-0",
                i % 2 === 0 ? "hover:-rotate-1" : "hover:rotate-1",
                c.field,
              )}
            >
              <Emoji icon={c.icon} size={64} className="focus-mode:hidden" />
              <strong className="mt-2 text-3xl leading-tight font-extrabold md:text-4xl">
                {c.headline}
              </strong>{" "}
              <span className="grow text-lg leading-relaxed">{c.blurb}</span>{" "}
              <span className="mt-3 font-bold underline decoration-2 underline-offset-4 group-hover:decoration-4">
                {c.action} <span aria-hidden="true">&rarr;</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
