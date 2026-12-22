import type { IconifyIcon } from "@iconify/react";
import hands from "@iconify-icons/fluent-emoji-flat/raising-hands";
import puzzle from "@iconify-icons/fluent-emoji-flat/puzzle-piece";
import sparkles from "@iconify-icons/fluent-emoji-flat/sparkles";
import {
  BookOpen,
  ChevronRight,
  Compass,
  HeartHandshake,
  MessageCircleHeart,
  Sparkles,
  Users,
} from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { usePublishedCourses } from "@/apis/courses";
import CourseCard from "@/components/CourseCard";
import Emoji from "@/components/Emoji";
import { HeroMascot } from "@/components/HeroMascot";
import { PREVIEWS } from "@/components/HomePreviews";
import { CalloutBand, type ChoiceCard } from "@/components/page";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { SECTIONS, type SectionId } from "@/lib/sections";
import { DISPLAY, TAP, TEXT_LINK } from "@/lib/styles";
import { trackEvent } from "@/utils/analytics";
import { cn } from "cn";

// the three choices. everything else (content, benefits) is in the footer
const CHOICES = SECTIONS.filter((s) => s.home);
const CHOICE_CARDS: ChoiceCard[] = CHOICES.map((s) => ({
  id: s.id,
  icon: s.emoji,
  headline: s.home!.headline,
  blurb: s.home!.blurb,
  action: s.home!.action,
  to: s.path,
  field: s.field,
}));

const HERO_ACCENT: Record<string, string> = {
  community: "text-[#d6336c] dark:text-[#ff9eb5]",
  care: "text-[#b45309] dark:text-[#ffd166]",
  courses: "text-[#0284c7] dark:text-[#8ccfff]",
};

const PILL_HOVER: Record<string, string> = {
  community: "hover:bg-community hover:border-edge/25 hover:shadow-[0_14px_32px_rgb(255_158_181/0.45)]",
  care: "hover:bg-care hover:border-edge/25 hover:shadow-[0_14px_32px_rgb(255_209_102/0.45)]",
  courses: "hover:bg-courses hover:border-edge/25 hover:shadow-[0_14px_32px_rgb(140_207_255/0.45)]",
};

const PILL_SUB: Record<string, string> = {
  community: "Ask & connect",
  care: "Find support",
  courses: "Free classes",
};

const HERO_STICKERS: Record<string, { icon: typeof Users; bg: string; pos: string; rot: string }[]> = {
  community: [
    { icon: MessageCircleHeart, bg: "bg-community", pos: "top-10 left-8", rot: "-rotate-12" },
    { icon: Users, bg: "bg-community", pos: "top-40 left-16", rot: "rotate-12" },
    { icon: HeartHandshake, bg: "bg-community", pos: "bottom-20 left-10", rot: "-rotate-6" },
    { icon: Sparkles, bg: "bg-community", pos: "top-12 right-12", rot: "rotate-12" },
    { icon: Users, bg: "bg-community", pos: "top-44 right-6", rot: "-rotate-12" },
    { icon: MessageCircleHeart, bg: "bg-community", pos: "bottom-20 right-14", rot: "rotate-6" },
  ],
  care: [
    { icon: Compass, bg: "bg-care", pos: "top-10 left-8", rot: "rotate-12" },
    { icon: HeartHandshake, bg: "bg-care", pos: "top-40 left-16", rot: "-rotate-12" },
    { icon: Sparkles, bg: "bg-care", pos: "bottom-20 left-10", rot: "rotate-6" },
    { icon: Compass, bg: "bg-care", pos: "top-12 right-12", rot: "-rotate-12" },
    { icon: Sparkles, bg: "bg-care", pos: "top-44 right-6", rot: "rotate-12" },
    { icon: HeartHandshake, bg: "bg-care", pos: "bottom-20 right-14", rot: "-rotate-6" },
  ],
  courses: [
    { icon: BookOpen, bg: "bg-courses", pos: "top-10 left-8", rot: "-rotate-6" },
    { icon: Sparkles, bg: "bg-courses", pos: "top-40 left-16", rot: "rotate-12" },
    { icon: Users, bg: "bg-courses", pos: "bottom-20 left-10", rot: "-rotate-12" },
    { icon: BookOpen, bg: "bg-courses", pos: "top-12 right-12", rot: "rotate-12" },
    { icon: Users, bg: "bg-courses", pos: "top-44 right-6", rot: "-rotate-6" },
    { icon: Sparkles, bg: "bg-courses", pos: "bottom-20 right-14", rot: "rotate-6" },
  ],
};

gsap.registerPlugin(ScrollTrigger, SplitText);

export default function LandingPage() {
  const { user } = useAuth();
  const { data: courses, isLoading } = usePublishedCourses();
  const [hovered, setHovered] = useState<string | null>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const reduced =
      root.classList.contains("calm") ||
      root.classList.contains("focus-mode") ||
      (typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (reduced || !titleRef.current) return;

    const ctx = gsap.context(() => {
      const split = SplitText.create(titleRef.current!, { type: "words" });
      gsap.from(split.words, {
        y: 22,
        rotation: 1.5,
        opacity: 0,
        duration: 0.55,
        stagger: 0.04,
        ease: "power3.out",
        clearProps: "transform",
      });

      for (const el of gsap.utils.toArray<HTMLElement>("[data-reveal]")) {
        gsap.from(el, {
          y: 24,
          opacity: 0,
          duration: 0.5,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: { trigger: el, start: "top 86%", once: true },
        });
      }
    }, pageRef);

    return () => ctx.revert();
  }, []);

  // admin route leaves a message here when it bounces someone
  useEffect(() => {
    const msg = sessionStorage.getItem("unauthorized_message");
    if (!msg) return;
    sessionStorage.removeItem("unauthorized_message");
    toast.error(msg);
  }, []);

  return (
    <div ref={pageRef}>
      <SEO />

      <section
        className="relative flex min-h-[calc(100svh-4.5rem)] items-center overflow-hidden"
        aria-labelledby="home-title"
      >
        <div className="relative mx-auto w-full max-w-page px-5 py-10 sm:px-6 md:px-12 md:py-16">
          {Object.entries(HERO_STICKERS).map(([id, items]) =>
            items.map((item, idx) => {
              const Icon = item.icon;
              const active = hovered === id;
              return (
                <span
                  key={`${id}-${idx}`}
                  aria-hidden="true"
                  style={{ transitionDelay: `${idx * 35}ms` }}
                  className={cn(
                    "pointer-events-none absolute hidden rounded-2xl border-2 border-edge p-3 text-foreground shadow-sm transition-all duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] lg:inline-flex calm:hidden focus-mode:hidden motion-reduce:hidden",
                    item.bg,
                    item.pos,
                    active ? cn("scale-100 opacity-100", item.rot) : "scale-50 opacity-0",
                  )}
                >
                  <Icon className="size-6" />
                </span>
              );
            }),
          )}

          <div className="relative mx-auto flex max-w-4xl flex-col items-center text-center">
            <h1 ref={titleRef} id="home-title" className={DISPLAY}>
              Where the neurodiverse community{" "}
              <span
                className={cn(
                  "transition-colors duration-200 calm:text-foreground focus-mode:text-foreground",
                  hovered && HERO_ACCENT[hovered],
                )}
              >
                connects and thrives
              </span>
            </h1>

            <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-muted-foreground md:text-2xl">
              Connect with families, find verified care, and learn together—all in one place.
            </p>

            <ul className="mt-8 flex w-full max-w-3xl flex-col items-stretch justify-center gap-3 p-0 list-none sm:mt-9 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
              {CHOICE_CARDS.map((c, i) => (
                <li
                  key={c.id}
                  style={{ animationDelay: `${i * 70}ms` }}
                  className="w-full animate-hero-card-pop sm:w-auto"
                >
                  <Link
                    to={c.to}
                    data-slot="choice"
                    onClick={() => trackEvent("cta_click", { location: "hero", label: c.headline })}
                    onMouseEnter={() => setHovered(c.id)}
                    onMouseLeave={() => setHovered(null)}
                    onFocus={() => setHovered(c.id)}
                    onBlur={() => setHovered(null)}
                    className={cn(
                      "group flex items-center gap-3.5 rounded-2xl border border-border/80 bg-card px-5 py-3.5 text-left text-foreground no-underline shadow-[0_6px_22px_rgb(0_0_0/0.07)] transition-all duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-y-1 hover:scale-[1.03] active:translate-y-0 active:scale-100 motion-reduce:transition-none motion-reduce:hover:transform-none calm:shadow-none calm:transition-none calm:hover:transform-none focus-mode:shadow-none focus-mode:transition-none focus-mode:hover:transform-none",
                      PILL_HOVER[c.id],
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-12 shrink-0 items-center justify-center rounded-xl border border-edge/15 transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3",
                        c.field,
                      )}
                    >
                      <Emoji icon={c.icon} size={28} className="focus-mode:hidden" />
                    </span>
                    <span className="flex flex-col">
                      <strong className="text-lg leading-tight font-extrabold">
                        {c.headline}
                      </strong>{" "}
                      <span className="text-sm text-muted-foreground transition-colors group-hover:text-foreground">
                        {hovered === c.id ? c.action : PILL_SUB[c.id]}
                      </span>
                    </span>
                    <ChevronRight
                      className="ml-1 size-4 text-muted-foreground transition-all duration-150 group-hover:translate-x-1 group-hover:text-foreground motion-reduce:transform-none"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-8">
              {!user && (
                <Button asChild size="pill">
                  <Link
                    to="/register"
                    onClick={() =>
                      trackEvent("cta_click", { location: "hero", label: "Sign up free" })
                    }
                  >
                    Sign up free
                  </Link>
                </Button>
              )}
              <HeroMascot className="w-40 sm:w-44 md:w-52" />
            </div>
          </div>
        </div>
      </section>

      <CalloutBand
        id="pro-title"
        eyebrow="For professionals"
        title="Are you a therapist, teacher or care provider?"
        cta={{
          label: "I'm a professional",
          to: "/professionals",
          onClick: () =>
            trackEvent("cta_click", { location: "band", label: "I'm a professional" }),
        }}
      >
        Teach sessions, answer questions as a verified professional, and manage your own care
        listing.
      </CalloutBand>

      {CHOICES.map((s, i) => {
        const right = i % 2 === 0;
        const second =
          s.id === "courses"
            ? {
                label: user ? "My courses" : s.secondary!.label,
                to: user ? "/courses/my-courses" : "/register?next=%2Fteach",
              }
            : (s.secondary ?? EXTRA_SECONDARY[s.id]);
        const Preview = s.id === "courses" ? null : PREVIEWS[s.id];
        return (
          <section
            key={s.id}
            className={cn("relative overflow-hidden transition-colors duration-500", s.field)}
          >
            <div
              className={cn(
                "relative mx-auto flex max-w-page flex-col items-center gap-12 px-6 py-16 md:px-12 md:py-24 lg:gap-16",
                right ? "lg:flex-row" : "lg:flex-row-reverse",
              )}
            >
              <div className="flex w-full flex-col gap-5 lg:w-[500px] lg:shrink-0">
                <h2 className={cn(DISPLAY, "md:text-6xl")}>{s.title}</h2>
                <p className="text-xl leading-relaxed">{s.about}</p>
                <div className="mt-1 flex flex-wrap items-center gap-5">
                  <Button asChild size="pill">
                    <Link
                      to={s.cta.to}
                      onClick={() =>
                        trackEvent("cta_click", { location: "band", label: s.cta.label })
                      }
                    >
                      {s.cta.label}
                    </Link>
                  </Button>
                  {second && (
                    <Link
                      to={second.to}
                      className={`${TEXT_LINK} ${TAP}`}
                      onClick={() => {
                        trackEvent("cta_click", { location: "band", label: second.label });
                        if (s.id === "courses" && !user) {
                          trackEvent("start_teaching_click", { location: "landing" });
                        }
                      }}
                    >
                      {second.label}
                    </Link>
                  )}
                </div>
              </div>
              {Preview && (
                <div className="relative w-full min-w-0 flex-1">
                  <Preview />
                </div>
              )}
              {s.id === "courses" && (
                <div className="relative grid w-full min-w-0 flex-1 gap-5 sm:grid-cols-2">
                  {isLoading && <Skeleton className="h-72 rounded-3xl" />}
                  {courses?.slice(0, 2).map((c, n) => (
                    <CourseCard
                      key={c.id}
                      course={c}
                      className={cn(
                        n % 2 ? "sm:mt-10 sm:rotate-2" : "sm:-rotate-2",
                        "calm:rotate-0 focus-mode:rotate-0",
                      )}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>
        );
      })}
      <section
        data-reveal
        className="mx-auto max-w-page px-6 py-16 md:px-12 md:py-20"
        aria-labelledby="why-title"
      >
        <h2 id="why-title" className={cn(DISPLAY, "mb-12 md:text-6xl")}>
          Why UniqueBrains?
        </h2>
        <div className="grid gap-12 md:grid-cols-3">
          {WHY.map((w) => (
            <div key={w.title} className="flex flex-col gap-3">
              <Emoji icon={w.icon} size={48} className="focus-mode:hidden" />
              <h3 className="text-2xl font-bold tracking-tight">{w.title}</h3>
              <p className="text-lg leading-relaxed text-muted-foreground">{w.text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

const WHY: { icon: IconifyIcon; title: string; text: string }[] = [
  {
    icon: puzzle,
    title: "Built for neurodiversity",
    text: "Every feature designed with neurodivergent individuals in mind. Clear interfaces, consistent patterns, and supportive guidance.",
  },
  {
    icon: hands,
    title: "Community-driven",
    text: "Built by and for the neurodiverse community. Real experiences, real support, real connections.",
  },
  {
    icon: sparkles,
    title: "Celebrate differences",
    text: 'We don\'t try to "fix" anyone. We celebrate neurodiversity and help everyone discover their unique strengths.',
  },
];

// extra link the old landing page had that sections.ts doesn't carry
const EXTRA_SECONDARY: Partial<Record<SectionId, { label: string; to: string }>> = {
  community: { label: "Share a tip", to: "/community" },
};
