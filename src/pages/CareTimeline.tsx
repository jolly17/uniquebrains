import { useNavigate } from "react-router-dom";

import PageHero from "@/components/PageHero";
import { MILESTONES } from "@/data/milestones";
import { cn } from "@/lib/utils";

// the css stroke width beat the svg attribute on both paths, so it's 8 everywhere
const LINE = "fill-none stroke-[#7c3aed] stroke-8 opacity-30 animate-dash [stroke-linecap:round]";

export default function CareTimeline() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-linear-135 from-[color:light-dark(#f5f3ff,rgb(139_92_246/0.06))] to-[color:light-dark(#ede9fe,rgb(139_92_246/0.12))] max-xs:px-2 max-xs:py-4">
      <PageHero
        title="🏥 Your Care Journey"
        subtitle="From diagnosis to college and beyond—navigate your care journey with our interactive roadmap. Find therapists, schools, and services that actually work."
      />

      <div className="relative mx-auto min-h-[1800px] max-w-[1200px] max-md:min-h-[2200px]">
        <svg
          viewBox="0 0 1200 2400"
          preserveAspectRatio="xMidYMid meet"
          className="pointer-events-none absolute inset-0 z-1 size-full max-md:hidden"
        >
          <path
            d="M 600 100 Q 800 200, 600 300 Q 400 400, 600 500 Q 800 600, 600 700 Q 400 800, 600 900 Q 800 1000, 600 1100 Q 400 1200, 600 1300 Q 800 1400, 600 1500 Q 400 1600, 600 1700"
            strokeDasharray="20,10"
            className={LINE}
          />
        </svg>
        <svg
          viewBox="0 0 100 2000"
          preserveAspectRatio="xMidYMid meet"
          className="pointer-events-none absolute top-0 left-1/2 z-1 hidden h-full w-[100px] -translate-x-1/2 max-md:block"
        >
          <path d="M 50 0 L 50 2000" strokeDasharray="15,8" className={LINE} />
        </svg>

        <div className="relative z-2 max-md:flex max-md:flex-col max-md:gap-8">
          {MILESTONES.map((m, i) => {
            const left = i % 2 === 0;
            const go = () => navigate(m.path);
            return (
              <div
                key={m.id}
                role="button"
                tabIndex={0}
                onClick={go}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && go()}
                aria-label={`Navigate to ${m.title}: ${m.description}`}
                style={{ top: `${100 + i * 200}px` }}
                className={cn(
                  "group absolute flex w-[450px] cursor-pointer items-center gap-6 rounded-[20px] bg-[color:light-dark(white,#1f2937)] p-8 shadow-[0_10px_30px_rgba(124,58,237,0.15)] transition-all duration-300 hover:-translate-y-2 hover:scale-102 hover:shadow-[0_20px_40px_rgba(124,58,237,0.25)] focus:outline-3 focus:outline-offset-4 focus:outline-[#7c3aed] max-lg:w-[400px]",
                  left
                    ? "left-[50px] origin-right max-lg:left-[30px]"
                    : "right-[50px] origin-left max-lg:right-[30px]",
                  "max-md:relative max-md:inset-auto max-md:top-0! max-md:mx-auto max-md:mb-8 max-md:w-full max-md:max-w-[500px] max-md:flex-col max-md:p-6 max-md:text-center max-xs:p-5",
                )}
              >
                <div className="flex size-[50px] shrink-0 items-center justify-center rounded-full bg-linear-135 from-[#7c3aed] to-[#a78bfa] text-[1.5rem] font-bold text-white shadow-[0_4px_12px_rgba(124,58,237,0.3)] max-xs:size-10 max-xs:text-[1.25rem]">
                  {m.order}
                </div>
                <div className="shrink-0 text-[3rem] leading-none max-md:text-[2.5rem] max-xs:text-[2rem]">
                  {m.icon}
                </div>
                <div className="flex-1">
                  <h3 className="mb-2 text-[1.5rem] font-semibold text-[color:light-dark(#1f2937,#f9fafb)] max-md:text-[1.25rem]">
                    {m.title}
                  </h3>
                  <p className="text-[1rem] leading-[1.5] text-[color:light-dark(#6b7280,#9ca3af)] max-xs:text-[0.9rem]">
                    {m.description}
                  </p>
                </div>
                <div className="shrink-0 text-[2rem] text-[#7c3aed] opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-x-[5px] group-hover:opacity-100 max-md:hidden">
                  →
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
