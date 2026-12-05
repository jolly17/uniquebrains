import {
  Briefcase,
  BookOpenText,
  GraduationCap,
  Handshake,
  House,
  MagnifyingGlass,
  PuzzlePiece,
  Star,
  type Icon,
} from "@phosphor-icons/react";
import { useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import PageHero from "@/components/PageHero";
import { MILESTONES } from "@/data/milestones";
import { PRESS } from "@/lib/styles";
import { cn } from "@/lib/utils";

const ICONS: Record<string, Icon> = {
  diagnosis: MagnifyingGlass,
  therapies: PuzzlePiece,
  education: BookOpenText,
  trainings: GraduationCap,
  "ngo-advocacy": Handshake,
  "care-home": House,
  "jobs-livelihood": Briefcase,
};

type Point = { x: number; y: number };
type Layout = { points: Point[]; width: number; height: number };

// stop x for the i-th stop: wide wave on desktop, gentle one hugging the left on mobile
const stopX = (i: number, width: number, mobile: boolean) =>
  mobile ? (i % 2 === 0 ? 24 : 40) : width * (i % 2 === 0 ? 0.33 : 0.67);

const pathFor = (pts: Point[]) =>
  pts.reduce((d, p, i) => {
    if (i === 0) return `M ${p.x} ${p.y}`;
    const prev = pts[i - 1];
    const k = (p.y - prev.y) * 0.55;
    return `${d} C ${prev.x} ${prev.y + k} ${p.x} ${p.y - k} ${p.x} ${p.y}`;
  }, "");

export default function CareTimeline() {
  const navigate = useNavigate();
  const wrap = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<Layout | null>(null);
  const [mobile, setMobile] = useState(false);
  const n = MILESTONES.length;

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => {
      const box = el.getBoundingClientRect();
      const isMobile = window.matchMedia("(max-width: 767px)").matches;
      const centres = [...el.querySelectorAll<HTMLElement>("[data-stop]")].map((s, i) => {
        const r = s.getBoundingClientRect();
        return { x: stopX(i, box.width, isMobile), y: r.top - box.top + r.height / 2 };
      });
      setMobile(isMobile);
      setLayout({ points: centres, width: box.width, height: box.height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.querySelectorAll("[data-stop]").forEach((s) => ro.observe(s));
    return () => ro.disconnect();
  }, []);

  const pts = layout?.points ?? [];

  return (
    <div>
      <PageHero
        title="Your Care Journey"
        subtitle="From diagnosis to college and beyond—navigate your care journey with our interactive roadmap. Find therapists, schools, and services that actually work."
      />

      <div ref={wrap} className="relative">
        {layout && (
          <svg
            aria-hidden="true"
            width={layout.width}
            height={layout.height}
            className="pointer-events-none absolute inset-0 overflow-visible"
          >
            <path
              d={pathFor(pts)}
              fill="none"
              strokeWidth={6}
              strokeLinecap="round"
              strokeDasharray="2 14"
              className="stroke-(--sec)"
            />
          </svg>
        )}

        <ol className="m-0 grid list-none auto-rows-fr gap-4 p-0">
          {MILESTONES.map((m, i) => {
            const left = i % 2 === 0;
            const Pic = ICONS[m.id] ?? Star;
            const go = () => navigate(m.path);
            const p = pts[i];
            return (
              <li key={m.id} data-stop className="relative">
                {p && (
                  <span
                    aria-hidden="true"
                    style={{ left: p.x, top: "50%" }}
                    className="absolute z-1 flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-(--sec) text-xl font-extrabold text-white ring-4 ring-(--page)"
                  >
                    {m.order}
                  </span>
                )}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={go}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      go();
                    }
                  }}
                  aria-label={`Navigate to ${m.title}: ${m.description}`}
                  style={
                    !mobile && p
                      ? left
                        ? { width: Math.max(p.x - 48 - 24, 0) }
                        : {
                            width: Math.max((layout?.width ?? 0) - p.x - 48 - 24, 0),
                            marginLeft: "auto",
                          }
                      : undefined
                  }
                  className={cn(
                    PRESS,
                    "flex h-full flex-col items-start gap-3 p-5 text-left max-md:ml-[72px]",
                  )}
                >
                  <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-(--sec-tint) text-(--sec)">
                    <Pic weight="duotone" size={32} />
                  </span>
                  <h3 className="m-0 text-xl text-(--ink)">{m.title}</h3>
                  <p className="m-0 leading-relaxed text-(--muted-ink)">{m.description}</p>
                </div>
              </li>
            );
          })}
        </ol>

        <div aria-hidden="true" data-stop className="relative mt-4 h-12">
          {pts[n] && (
            <span
              style={{ left: mobile ? 0 : pts[n].x, top: "50%" }}
              className="absolute z-1 -translate-y-1/2 rounded-full bg-(--sun) px-5 py-2 font-extrabold whitespace-nowrap text-[#1d2b36] ring-4 ring-(--page) md:-translate-x-1/2"
            >
              And beyond
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
