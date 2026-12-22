import type { IconifyIcon } from "@iconify/react";
import hands from "@iconify-icons/fluent-emoji-flat/raising-hands";
import puzzle from "@iconify-icons/fluent-emoji-flat/puzzle-piece";
import sparkles from "@iconify-icons/fluent-emoji-flat/sparkles";
import lotus from "@iconify-icons/fluent-emoji-flat/lotus";
import arts from "@iconify-icons/fluent-emoji-flat/performing-arts";
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { usePublishedCourses } from "@/apis/courses";
import CourseCard from "@/components/CourseCard";
import Emoji, { FloatingEmoji } from "@/components/Emoji";
import { PREVIEWS } from "@/components/HomePreviews";
import { CalloutBand, ChoiceCardGrid, type ChoiceCard } from "@/components/page";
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

export default function LandingPage() {
  const { user } = useAuth();
  const { data: courses, isLoading } = usePublishedCourses();

  // admin route leaves a message here when it bounces someone
  useEffect(() => {
    const msg = sessionStorage.getItem("unauthorized_message");
    if (!msg) return;
    sessionStorage.removeItem("unauthorized_message");
    toast.error(msg);
  }, []);

  return (
    <>
      <SEO />

      <section className="relative overflow-hidden" aria-labelledby="home-title">
        <div className="relative mx-auto max-w-page px-6 py-8 md:px-12 md:py-10">
          <div className="md:grid md:grid-cols-[1fr_240px] md:items-center md:gap-8 lg:grid-cols-[1fr_320px]">
            <div className="relative max-w-3xl">
              <h1 id="home-title" className={DISPLAY}>
                Where the neurodiverse community connects and thrives
              </h1>
              {!user && (
                <Button asChild size="pill" className="mt-7">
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
              <p className="mt-7 max-w-[42ch] text-xl leading-relaxed text-muted-foreground md:text-2xl">
                Connect with neurodivergent individuals and families, find verified care, and learn
                together—all in one place.
              </p>
            </div>
            <img
              src="/Uniquebrains-mascot.png"
              alt=""
              className="pointer-events-none hidden w-full rotate-6 animate-drift transition-transform duration-500 motion-reduce:animate-none md:block calm:w-48 calm:justify-self-end calm:animate-none focus-mode:hidden"
            />
          </div>

          <ChoiceCardGrid
            heading="What would you like to do today?"
            choices={CHOICE_CARDS}
            onSelect={(c) => trackEvent("cta_click", { location: "hero", label: c.headline })}
          />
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
            <FloatingEmoji
              icon={s.emoji}
              size={280}
              className={cn("-top-10 max-sm:opacity-20", right ? "-right-16" : "-left-16")}
            />
            <FloatingEmoji
              icon={ACCENT[s.id]!}
              size={130}
              seed={1}
              className={cn("-bottom-8 hidden lg:block", right ? "right-[430px]" : "left-[430px]")}
            />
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
      <section className="mx-auto max-w-page px-6 py-16 md:px-12 md:py-20" aria-labelledby="why-title">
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
    </>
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

// small second emoji on each band
const ACCENT: Partial<Record<SectionId, IconifyIcon>> = {
  courses: arts,
  community: sparkles,
  care: lotus,
};

// extra link the old landing page had that sections.ts doesn't carry
const EXTRA_SECONDARY: Partial<Record<SectionId, { label: string; to: string }>> = {
  community: { label: "Share a tip", to: "/community" },
};
