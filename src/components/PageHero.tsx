import type { ReactNode } from "react";

type Props = {
  title: string;
  subtitle?: string;
  children?: ReactNode;
};

// full-bleed banner at the top of a page, pulls out of the layout's padding
export default function PageHero({ title, subtitle, children }: Props) {
  return (
    <div className="relative -mx-8 -mt-8 w-[calc(100%+4rem)] overflow-hidden bg-(image:--gradient-primary) px-5 pt-[50px] pb-10 text-center text-white before:pointer-events-none before:absolute before:inset-0 before:bg-[radial-gradient(circle_at_20%_80%,rgba(255,255,255,0.1)_0%,transparent_50%),radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.1)_0%,transparent_50%),radial-gradient(circle_at_40%_40%,rgba(255,255,255,0.05)_0%,transparent_30%)] before:content-[''] max-md:-mx-4 max-md:-mt-4 max-md:w-[calc(100%+2rem)] max-md:px-4 max-md:pt-10 max-md:pb-8">
      <div className="relative z-1 mx-auto max-w-[800px] animate-hero-in">
        <h1 className="mb-3 text-[2.25rem] font-bold [text-shadow:0_2px_4px_rgba(0,0,0,0.1)] max-md:text-[1.5rem]">
          {title}
        </h1>
        {subtitle && (
          <p className="mx-auto max-w-[700px] text-[1rem] leading-[1.8] opacity-95 max-md:text-[0.875rem]">
            {subtitle}
          </p>
        )}
        {children}
      </div>
    </div>
  );
}

// buttons that sit under the subtitle on a few heroes
export const HERO_ACTIONS =
  "mt-6 flex flex-wrap justify-center gap-4 max-md:flex-col max-md:items-stretch max-md:px-4";
const HERO_BTN =
  "flex min-h-11 items-center justify-center gap-2 rounded-lg px-8 py-3 font-semibold no-underline transition-all duration-200 hover:-translate-y-0.5 max-md:w-full";
export const HERO_BTN_PRIMARY = `${HERO_BTN} bg-white text-(--color-indigo) shadow-(--shadow-md) hover:shadow-(--shadow-lg)`;
export const HERO_BTN_SECONDARY = `${HERO_BTN} border-2 border-white bg-white/20 text-white hover:bg-white/30`;
