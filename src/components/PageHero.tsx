import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";

import { SECTIONS, sectionFor } from "@/lib/sections";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/lib/styles";

type Props = {
  title: string;
  subtitle?: string;
  children?: ReactNode;
};

// plain page header: pictogram tile, big title, one line about the page, optional buttons
export default function PageHero({ title, subtitle, children }: Props) {
  const { pathname } = useLocation();
  const Icon = SECTIONS.find((s) => s.key === sectionFor(pathname))?.icon;

  return (
    <header className="mb-10 max-w-[46rem] pt-2">
      <div className="flex items-center gap-4">
        {Icon && (
          <span
            aria-hidden="true"
            className="grid size-14 shrink-0 place-items-center rounded-2xl bg-(--sec-tint) text-(--sec) max-md:size-12"
          >
            <Icon weight="duotone" size={32} />
          </span>
        )}
        <h1 className="text-[2.5rem] text-(--ink) max-md:text-[2rem]">{title}</h1>
      </div>
      {subtitle && <p className="mt-3 text-lg leading-relaxed text-(--muted-ink)">{subtitle}</p>}
      {children}
    </header>
  );
}

export const HERO_ACTIONS = "mt-6 flex flex-wrap gap-4 max-md:flex-col max-md:items-stretch";
export const HERO_BTN_PRIMARY = BTN_PRIMARY;
export const HERO_BTN_SECONDARY = BTN_SECONDARY;
