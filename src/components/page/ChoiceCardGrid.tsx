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
        {choices.map((c) => (
          <li key={c.id}>
            {/* data-slot opts out of the global link underline, so only the action line is underlined */}
            <Link
              to={c.to}
              data-slot="choice"
              onClick={() => onSelect?.(c)}
              className={cn(
                "group flex h-full flex-col gap-2 rounded-2xl border-2 border-edge p-6 text-foreground transition-transform hover:-translate-y-1 md:p-7 calm:hover:translate-y-0",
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
