import { Bookmark } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import Emoji from "@/components/Emoji";
import { PageField } from "@/components/page/PageField";
import SEO from "@/components/SEO";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/context/AuthContext";
import { COUNTRIES } from "@/data/countries";
import { MILESTONES } from "@/data/milestones";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "cn";

export default function CareTimeline() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const country = params.get("country") ?? COUNTRIES[0].code;
  // the stop the road is filled up to, follows hover, focus, and tap
  const [here, setHere] = useState(0);

  const progress = (FIRST + here * STEP) / (FIRST + (MILESTONES.length - 1) * STEP);

  return (
    <>
      <SEO
        title="Care Roadmap for Neurodivergent Individuals | UniqueBrains"
        description="Navigate your care journey from diagnosis to employment. Find therapists, schools, and services with our interactive roadmap for neurodivergent individuals and families."
        keywords="neurodiversity care, autism services, ADHD support, special education, therapy services, care roadmap"
      />
      <PageField
        sectionId="care"
        title="Your care journey"
        description="From diagnosis to college and beyond, navigate your care journey with our interactive roadmap. Find therapists, schools, and services that actually work."
      />

      <section className="mx-auto max-w-page overflow-x-clip px-6 py-14 md:px-12">
        <Card
          variant="panel"
          className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-4 p-4 sm:gap-5 sm:p-5"
        >
          <div>
            <p className="text-lg font-bold">
              Pick the stage you're at. We'll show services near you.
            </p>
            {user && (
              <Button asChild variant="secondary" size="pill" className="mt-3">
                <Link to="/courses/my-courses?tab=saved">
                  <Bookmark className="size-4" aria-hidden="true" />
                  <span>View saved providers</span>
                </Link>
              </Button>
            )}
          </div>
          <label className="flex flex-col gap-1.5 text-sm font-bold text-muted-foreground">
            Country
            <Select
              value={country}
              onValueChange={(v) => setParams({ country: v }, { replace: true })}
            >
              <SelectTrigger className="h-11 w-full min-w-52 rounded-full border border-border bg-card px-4 text-base text-foreground shadow-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {COUNTRIES.map((c) => (
                  <SelectItem key={c.code} value={c.code} className="text-base">
                    {c.flag} {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
        </Card>

        <div className="relative mt-10 lg:h-[1480px]">
          {/* wide screens get the winding road, small ones a straight line down the side */}
          <svg
            viewBox="0 0 1200 1480"
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-1/2 hidden h-[1480px] w-[1200px] -translate-x-1/2 overflow-visible lg:block"
          >
            <path
              d={ROAD}
              className={cn(
                ROAD_PATH,
                "stroke-edge stroke-[52px] calm:stroke-border calm:stroke-14",
              )}
            />
            <path d={ROAD} className={cn(ROAD_PATH, "stroke-care stroke-[44px] calm:stroke-8")} />
            <path
              d={ROAD}
              className={cn(
                ROAD_PATH,
                "stroke-foreground stroke-3 [stroke-dasharray:14_12] calm:opacity-50",
              )}
            />
            <path
              d={ROAD}
              pathLength={1000}
              strokeDasharray="1000 1000"
              strokeDashoffset={1000 - progress * 1000}
              className={cn(
                ROAD_PATH,
                "stroke-foreground stroke-4 transition-[stroke-dashoffset] duration-500 motion-reduce:transition-none calm:stroke-3 calm:transition-none",
              )}
            />
          </svg>
          <span
            aria-hidden="true"
            className="absolute top-0 bottom-0 left-5 w-1 bg-edge lg:hidden calm:w-0.5 calm:bg-border"
          />

          <Card
            variant="panel"
            asChild
            className="absolute top-0 left-1/2 z-10 hidden -translate-x-1/2 rounded-full border-2 border-solid border-edge px-5 py-2 text-lg font-bold whitespace-nowrap shadow-sm lg:block"
          >
            <span>Start here</span>
          </Card>

          <ol className="flex list-none flex-col gap-6 pl-0 lg:block">
            {MILESTONES.map((m, i) => {
              const on = i === here;
              return (
                <li
                  key={m.id}
                  style={{ "--y": `${FIRST + i * STEP}px` } as React.CSSProperties}
                  className="relative lg:absolute lg:inset-x-0 lg:top-(--y) lg:h-0"
                >
                  <button
                    type="button"
                    data-slot="step"
                    onClick={() => setHere(i)}
                    onFocus={() => setHere(i)}
                    aria-pressed={on}
                    aria-label={`Mark stage ${m.order}: ${m.title} as current stage`}
                    className={cn(
                      "absolute top-5 left-0 z-10 grid size-11 cursor-pointer place-items-center rounded-full border-2 border-solid border-edge text-lg font-extrabold shadow-sm transition-colors lg:top-0 lg:left-1/2 lg:size-14 lg:-translate-x-1/2 lg:-translate-y-1/2 lg:text-2xl",
                      on
                        ? "bg-foreground text-background"
                        : "bg-card text-foreground hover:bg-care",
                    )}
                  >
                    {m.order}
                  </button>
                  <Card
                    variant="panel"
                    onMouseEnter={() => setHere(i)}
                    className={cn(
                      "relative z-10 ml-14 flex flex-col items-start gap-2 p-4 sm:ml-20 sm:p-5 lg:absolute lg:-top-24 lg:ml-0 lg:w-[min(480px,42%)]",
                      i % 2 === 0 ? "lg:left-0" : "lg:right-0",
                      on ? "bg-care border-edge/40 shadow-md" : "bg-care/25 border-edge/20",
                    )}
                  >
                    <Link
                      to={`${m.path}?country=${country}`}
                      aria-label={`Find ${m.noun} services: ${m.title}, stage ${m.order} of ${MILESTONES.length}`}
                      onFocus={() => setHere(i)}
                      className="flex w-full flex-col items-start gap-3 no-underline after:absolute after:inset-0 after:content-[''] sm:flex-row sm:gap-4"
                    >
                      <span className="shrink-0 rounded-2xl bg-care/45 p-2.5">
                        <Emoji icon={m.icon} />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-1.5 break-words">
                        <span className="flex flex-wrap items-center justify-between gap-2">
                          <strong className="text-xl leading-tight sm:text-2xl">{m.title}</strong>
                          {on && (
                            <span className="inline-flex items-center rounded-full bg-foreground px-2.5 py-0.5 text-xs font-bold text-background">
                              You are here
                            </span>
                          )}
                        </span>
                        <span className="text-base leading-relaxed">{m.description}</span>
                        <span className="mt-1 inline-flex w-fit items-center rounded-full border border-edge/20 bg-card px-3.5 py-1 text-sm font-bold text-foreground no-underline shadow-xs">
                          Find {m.noun} services
                        </span>
                      </span>
                    </Link>
                    {!on && (
                      <div className="relative z-10 sm:pl-19">
                        <button
                          type="button"
                          onClick={() => setHere(i)}
                          className="hidden cursor-pointer text-sm font-bold text-muted-foreground underline underline-offset-4 hover:text-foreground max-lg:inline-flex max-lg:min-h-11 max-lg:items-center pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:items-center"
                        >
                          I&apos;m here
                        </button>
                      </div>
                    )}
                  </Card>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
    </>
  );
}

const FIRST = 130;
const STEP = 200;

// straight in from the start marker, then a smooth vertical-tangent S between stops
const ROAD = MILESTONES.slice(1).reduce((d, _, i) => {
  const y = FIRST + i * STEP;
  const bend = i % 2 === 0 ? 55 : -55;
  return `${d} C 600 ${y + 55} ${600 + bend} ${y + 45} ${600 + bend} ${y + 100} S 600 ${y + 145} 600 ${y + STEP}`;
}, `M600 40 L600 ${FIRST}`);

const ROAD_PATH = "fill-none [stroke-linecap:round] [stroke-linejoin:round]";
