import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle, HandHeart, PuzzlePiece, Sparkle } from "@phosphor-icons/react";

import SEO from "@/components/SEO";
import { useAuth } from "@/context/AuthContext";
import { useDonationLink } from "@/hooks/useDonationLink";
import { Button } from "@/components/ui/button";
import { BTN_LIP, NOTE, PRESS, SHEET } from "@/lib/styles";
import { SECTIONS } from "@/lib/sections";
import { cn } from "@/lib/utils";

const VOLUNTEER = "mailto:hello@uniquebrains.org?subject=I would like to volunteer";

const SUPPORT_POINTS = [
  "Keep the platform 100% free for all families",
  "Add new features and courses",
  "Support instructors who volunteer their time",
  "Maintain and improve our technology",
  "Reach more neurodivergent children worldwide",
];

const WHY = [
  {
    icon: PuzzlePiece,
    title: "Built for Neurodiversity",
    text: "Every feature designed with neurodivergent individuals in mind. Clear interfaces, consistent patterns, and supportive guidance.",
  },
  {
    icon: HandHeart,
    title: "Community-Driven",
    text: "Built by and for the neurodiverse community. Real experiences, real support, real connections.",
  },
  {
    icon: Sparkle,
    title: "Celebrate Differences",
    text: 'We don\'t try to "fix" anyone. We celebrate neurodiversity and help everyone discover their unique strengths.',
  },
];

const H2 = "text-[2rem] text-(--ink) max-md:text-[1.625rem]";
const TILE = "grid shrink-0 place-items-center rounded-2xl bg-(--sec-tint) text-(--sec)";
const PRIMARY = BTN_LIP.default;
const OUTLINE = cn(BTN_LIP.outline, "text-(--ink)");

export default function LandingPage() {
  const { user } = useAuth();
  const donationLink = useDonationLink();
  const [notice, setNotice] = useState(() => sessionStorage.getItem("unauthorized_message") ?? "");

  useEffect(() => {
    if (!notice) return;
    sessionStorage.removeItem("unauthorized_message");
    const t = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  // second button on some section cards
  const extra: Record<string, { to: string; label: string }> = {
    courses: {
      to: user ? "/courses/my-courses" : "/register?role=instructor",
      label: "Start Teaching",
    },
    community: { to: "/community", label: "Share a Tip" },
  };

  return (
    <>
      <SEO />
      {notice && (
        <div
          role="alert"
          className="mb-6 rounded-xl border-[1.5px] border-(--danger) bg-(--color-danger-light) px-5 py-3 font-semibold text-(--ink)"
        >
          {notice}
        </div>
      )}

      <section className="pt-4">
        <h1 className="text-[4rem] leading-[1.1] text-(--ink) max-md:text-[2.75rem]">
          UniqueBrains
        </h1>
        <p className="mt-3 max-w-[30ch] text-[1.75rem] font-bold text-(--ink) max-md:text-[1.375rem]">
          Where the neurodiverse community connects and thrives
        </p>
        <p className="mt-4 max-w-[60ch] text-xl leading-relaxed text-(--muted-ink)">
          A platform built for neurodivergent individuals and their families. Learn, connect, share,
          and find the care you need—all in one place.
        </p>

        <h2 className="mt-10 text-[1.625rem] text-(--ink)">What would you like to do?</h2>
        <div className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] gap-5 max-md:grid-cols-2 max-md:gap-4">
          {SECTIONS.map((s) => (
            <Link
              key={s.to}
              to={s.to}
              data-section={s.key}
              className={cn(PRESS, "flex flex-col items-center gap-4 px-4 pt-6 pb-5 text-center")}
            >
              <span aria-hidden="true" className={cn(TILE, "size-24 max-md:size-20")}>
                <s.icon weight="duotone" size={56} />
              </span>
              <span className="text-xl font-extrabold">{s.verb}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-16 grid grid-cols-[repeat(auto-fit,minmax(20rem,1fr))] gap-6 max-md:grid-cols-1">
        {SECTIONS.map((s) => (
          <article
            key={s.key}
            data-section={s.key}
            className={cn(SHEET, "flex flex-col p-8 max-md:p-6")}
          >
            <div className="flex items-center gap-4">
              <span aria-hidden="true" className={cn(TILE, "size-14")}>
                <s.icon weight="duotone" size={32} />
              </span>
              <h2 className="text-[1.75rem] text-(--ink)">{s.title}</h2>
            </div>
            <p className="mt-4 mb-6 grow text-lg leading-relaxed text-(--muted-ink)">{s.about}</p>
            <div className="flex flex-wrap gap-4 max-md:flex-col max-md:items-stretch">
              <Button asChild className={PRIMARY}>
                <Link to={s.cta.to}>{s.cta.label}</Link>
              </Button>
              {extra[s.key] && (
                <Button asChild variant="outline" className={OUTLINE}>
                  <Link to={extra[s.key].to}>{extra[s.key].label}</Link>
                </Button>
              )}
            </div>
          </article>
        ))}
      </section>

      <section className={cn(NOTE, "mt-16 bg-(--sun-tint) p-10 max-md:p-6")}>
        <h2 className={H2}>Help Us Keep UniqueBrains Free</h2>
        <p className="mt-3 max-w-[60ch] text-lg text-(--ink)">
          Running a platform takes resources—servers, development, and support. Your donation helps
          us:
        </p>
        <ul className="my-6 grid list-none gap-3 p-0">
          {SUPPORT_POINTS.map((point) => (
            <li key={point} className="flex items-center gap-3 text-lg text-(--ink)">
              <CheckCircle
                weight="duotone"
                size={26}
                aria-hidden="true"
                className="shrink-0 text-(--brand)"
              />
              {point}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-4 max-md:flex-col max-md:items-stretch">
          <Button asChild className={cn(PRIMARY, BTN_LIP.lg)}>
            <a href={donationLink} target="_blank" rel="noopener noreferrer">
              Donate Now
            </a>
          </Button>
          <Button asChild variant="outline" className={cn(OUTLINE, BTN_LIP.lg)}>
            <a href={VOLUNTEER}>Volunteer Your Time</a>
          </Button>
        </div>
        <p className="mt-6 text-lg text-(--ink) italic">
          Every contribution, no matter how small, makes a difference in a child's learning journey.
        </p>
      </section>

      <section className="mt-16">
        <h2 className={H2}>Why UniqueBrains?</h2>
        <div className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(16rem,1fr))] gap-6 max-md:grid-cols-1">
          {WHY.map((w) => (
            <div key={w.title} className={cn(SHEET, "p-7")}>
              <span aria-hidden="true" className={cn(TILE, "size-14 bg-(--sun-tint) text-(--ink)")}>
                <w.icon weight="duotone" size={32} />
              </span>
              <h3 className="mt-4 text-[1.375rem] text-(--ink)">{w.title}</h3>
              <p className="mt-2 leading-relaxed text-(--muted-ink)">{w.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={cn(SHEET, "mt-16 p-10 text-center max-md:p-6")}>
        <h2 className={H2}>Ready to Join Our Community?</h2>
        <p className="mt-3 text-lg text-(--muted-ink)">
          Connect, learn, and thrive with UniqueBrains today.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-4 max-md:flex-col max-md:items-stretch">
          <Button asChild className={cn(PRIMARY, BTN_LIP.lg)}>
            <Link to="/register">Sign Up Free</Link>
          </Button>
          <Button asChild variant="outline" className={cn(OUTLINE, BTN_LIP.lg)}>
            <a href={VOLUNTEER}>Volunteer Your Time</a>
          </Button>
        </div>
      </section>
    </>
  );
}
