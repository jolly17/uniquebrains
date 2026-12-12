import type { IconifyIcon } from "@iconify/react";
import hands from "@iconify-icons/fluent-emoji-flat/raising-hands";
import puzzle from "@iconify-icons/fluent-emoji-flat/puzzle-piece";
import sparkles from "@iconify-icons/fluent-emoji-flat/sparkles";
import books from "@iconify-icons/fluent-emoji-flat/books";
import lotus from "@iconify-icons/fluent-emoji-flat/lotus";
import arts from "@iconify-icons/fluent-emoji-flat/performing-arts";
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import { usePublishedCourses } from "@/apis/courses";
import CourseCard from "@/components/CourseCard";
import Emoji, { FloatingEmoji } from "@/components/Emoji";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { PREVIEWS } from "@/components/HomePreviews";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { useDonationLink } from "@/hooks/useDonationLink";
import { trackEvent } from "@/utils/analytics";
import { SECTIONS, type Section, type SectionId } from "@/lib/sections";
import { DISPLAY, HEADING, TEXT_LINK } from "@/lib/styles";
import { cn } from "@/lib/utils";

export default function LandingPage() {
  const { user } = useAuth();
  const donationLink = useDonationLink();
  const { data: courses, isLoading } = usePublishedCourses();

  // admin route leaves a message here when it bounces someone
  useEffect(() => {
    const msg = sessionStorage.getItem("unauthorized_message");
    if (!msg) return;
    sessionStorage.removeItem("unauthorized_message");
    toast.error(msg);
  }, []);

  const secondary = (s: Section) =>
    s.id === "courses"
      ? {
          label: user ? "My courses" : s.secondary!.label,
          to: user ? "/courses/my-courses" : "/register?role=instructor",
        }
      : (s.secondary ?? EXTRA_SECONDARY[s.id]);

  return (
    <>
      <SEO />

      <section className="relative overflow-hidden">
        <div className="relative mx-auto max-w-page px-6 py-8 md:px-12 md:py-10">
          <img
            src="/Uniquebrains-mascot.png"
            alt=""
            className="pointer-events-none absolute top-10 -right-8 hidden w-72 rotate-6 animate-drift transition-transform duration-500 motion-reduce:animate-none md:block lg:w-96 calm:w-48 calm:animate-none focus-mode:hidden"
          />
          <FloatingEmoji
            icon={sparkles}
            size={110}
            seed={2}
            className="top-[300px] right-[210px] hidden lg:block"
          />
          <FloatingEmoji
            icon={hands}
            size={150}
            seed={1}
            className="top-[330px] right-10 hidden lg:block"
          />
          <div className="relative max-w-3xl">
            <h1 className={cn(DISPLAY, "max-sm:text-4xl")}>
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
              A platform built for neurodivergent individuals and their families. Learn, connect,
              share, and find the care you need, all in one place.
            </p>
          </div>

          <h2 className="relative mt-16 mb-5 text-3xl font-bold tracking-tight">
            What do you need today?
          </h2>
          <div className="relative grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
            {SECTIONS.map((s) => (
              <Link
                key={s.id}
                to={s.path}
                onClick={() => trackEvent("cta_click", { location: "hero", label: s.verb })}
                className={cn(
                  "flex flex-col gap-3.5 rounded-2xl border-2 border-edge p-5 transition-transform hover:-translate-y-1 calm:hover:translate-y-0",
                  s.field,
                )}
              >
                <Emoji icon={s.emoji} size={48} />
                <span className="flex flex-col">
                  <strong className="text-xl leading-tight">{s.verb}</strong>
                  <span className="text-base">{s.label}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {SECTIONS.map((s, i) => {
        const right = i % 2 === 0;
        const second = secondary(s);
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
              icon={ACCENT[s.id]}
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
                      className={TEXT_LINK}
                      onClick={() =>
                        trackEvent("cta_click", { location: "band", label: second.label })
                      }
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

      <section className="mx-auto max-w-page px-6 py-20 md:px-12 md:py-24">
        <h2 className={cn(DISPLAY, "mb-12 md:text-6xl")}>Why UniqueBrains?</h2>
        <div className="grid gap-12 md:grid-cols-3">
          {WHY.map((w) => (
            <div key={w.title} className="flex flex-col gap-3">
              <Emoji icon={w.icon} size={48} />
              <h3 className="text-2xl font-bold tracking-tight">{w.title}</h3>
              <p className="text-lg leading-relaxed text-muted-foreground">{w.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="relative overflow-hidden bg-foreground text-background">
        <FloatingEmoji icon={hands} size={260} className="-right-10 -bottom-14 max-sm:opacity-20" />
        <div className="relative mx-auto grid max-w-page gap-12 px-6 py-20 md:grid-cols-2 md:gap-16 md:px-12 md:py-24">
          <div className="flex flex-col gap-5">
            <h2 className={cn(HEADING, "md:text-6xl")}>Help us keep UniqueBrains free</h2>
            <p className="max-w-[40ch] text-xl leading-relaxed">
              Running a platform takes resources: servers, development, and support. Your donation
              helps us:
            </p>
            <ul className="flex list-disc flex-col gap-2 pl-6 text-lg">
              {SUPPORT_POINTS.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
          <div className="flex max-w-md flex-col justify-end gap-6">
            <p className="text-2xl leading-snug">
              Every contribution, no matter how small, makes a difference in a child's learning
              journey.
            </p>
            <div className="flex flex-wrap items-center gap-5">
              <Button asChild size="pill" className="bg-care text-foreground">
                <a
                  href={donationLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent("donate_click")}
                >
                  Donate now
                </a>
              </Button>
              <a href={VOLUNTEER} className={TEXT_LINK}>
                Volunteer your time
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-join transition-colors duration-500">
        <FloatingEmoji icon={puzzle} size={230} className="top-10 right-16 max-sm:opacity-20" />
        <FloatingEmoji
          icon={sparkles}
          size={160}
          seed={1}
          className="-right-8 -bottom-8 max-sm:opacity-20"
        />
        <div className="relative mx-auto max-w-page px-6 py-20 md:px-12 md:py-24">
          <div className="flex max-w-xl flex-col gap-5">
            <h2 className={cn(DISPLAY, "md:text-6xl")}>Ready to join our community?</h2>
            <p className="text-xl leading-relaxed">
              Connect, learn, and thrive with UniqueBrains today.
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-5">
              {!user && (
                <Button asChild size="pill">
                  <Link
                    to="/register"
                    onClick={() =>
                      trackEvent("cta_click", { location: "footer", label: "Sign up free" })
                    }
                  >
                    Sign up free
                  </Link>
                </Button>
              )}
              <a
                href={VOLUNTEER}
                className={TEXT_LINK}
                onClick={() =>
                  trackEvent("cta_click", { location: "footer", label: "Volunteer your time" })
                }
              >
                Volunteer your time
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

const VOLUNTEER = "mailto:hello@uniquebrains.org?subject=I would like to volunteer";

const SUPPORT_POINTS = [
  "Keep the platform 100% free for all families",
  "Add new features and courses",
  "Support instructors who volunteer their time",
  "Maintain and improve our technology",
  "Reach more neurodivergent children worldwide",
];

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
const ACCENT: Record<SectionId, IconifyIcon> = {
  courses: arts,
  community: sparkles,
  content: books,
  care: lotus,
  benefits: arts,
};

// extra links the old landing page had that sections.ts doesn't carry
const EXTRA_SECONDARY: Partial<Record<SectionId, { label: string; to: string }>> = {
  community: { label: "Share a tip", to: "/community" },
};
