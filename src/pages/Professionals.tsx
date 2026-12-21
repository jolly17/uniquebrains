import graduationCap from "@iconify-icons/fluent-emoji-flat/graduation-cap";
import pushpin from "@iconify-icons/fluent-emoji-flat/round-pushpin";
import stethoscope from "@iconify-icons/fluent-emoji-flat/stethoscope";
import type { IconifyIcon } from "@iconify/react";
import { Link } from "react-router-dom";
import Emoji from "@/components/Emoji";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { DISPLAY, TAP, TEXT_LINK } from "@/lib/styles";
import { trackEvent } from "@/utils/analytics";
import { cn } from "cn";

type Choice = {
  id: string;
  icon: IconifyIcon;
  headline: string;
  blurb: string;
  action: string;
  to: string;
  field: string;
};

// same three-card shape as the home page, in the colours of courses, community and care
const CHOICES: Choice[] = [
  {
    id: "offer",
    icon: graduationCap,
    headline: "Offer sessions",
    blurb: "Create a course, set your schedule, and teach live or at your own pace.",
    action: "Start teaching",
    to: "/teach",
    field: "bg-courses",
  },
  {
    id: "engage",
    icon: stethoscope,
    headline: "Engage",
    blurb:
      "Answer parents' questions. Verified professionals get a highlighted badge and a profile.",
    action: "Go to the community",
    to: "/community",
    field: "bg-community",
  },
  {
    id: "claim",
    icon: pushpin,
    headline: "Claim a care page",
    blurb: "Find your listing in the care directory, claim it, and keep your details up to date.",
    action: "Find my listing",
    to: "/care",
    field: "bg-care",
  },
];

export default function Professionals() {
  const { user } = useAuth();

  return (
    <>
      <SEO
        title="For professionals | UniqueBrains"
        description="Offer sessions, answer questions as a verified professional, and claim your listing in the UniqueBrains care directory."
      />

      <div className="overflow-hidden">
      <section className="relative mx-auto max-w-page px-6 py-8 md:px-12 md:py-10" aria-labelledby="pro-hero">
          <img
            src="/Uniquebrains-mascot.png"
            alt=""
            className="pointer-events-none absolute top-10 -right-8 hidden w-72 rotate-6 animate-drift transition-transform duration-500 motion-reduce:animate-none md:block lg:w-96 calm:w-48 calm:animate-none focus-mode:hidden"
          />
        <Link to="/" className={cn(TEXT_LINK, TAP, "mb-4 inline-flex")}>
          <span aria-hidden="true">&larr;</span>&nbsp;Back to the main page
        </Link>
        <div className="relative max-w-3xl">
          <h1 id="pro-hero" className={cn(DISPLAY, "hyphens-none max-sm:text-4xl")}>
            Reach the families who need you
          </h1>
          <p className="mt-7 max-w-[42ch] text-xl leading-relaxed text-muted-foreground md:text-2xl">
            UniqueBrains is a free, trusted space for neurodivergent people and their families.
            Share your expertise in the way that suits you.
          </p>
        </div>

        <h2 className="mt-14 mb-5 text-3xl font-bold tracking-tight">
          How would you like to take part?
        </h2>
        <ul className="m-0 grid list-none gap-5 p-0 md:grid-cols-3">
          {CHOICES.map((c) => (
            <li key={c.id}>
              <Link
                to={c.to}
                data-slot="choice"
                onClick={() => trackEvent("cta_click", { location: "professionals", label: c.headline })}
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
      </section>
      </div>

      <section
        aria-labelledby="trust-title"
        className="bg-primary text-primary-foreground transition-colors duration-500 calm:bg-muted calm:text-foreground"
      >
        <div className="mx-auto flex max-w-page flex-col gap-6 px-6 py-10 md:flex-row md:items-center md:justify-between md:gap-12 md:px-12 md:py-14">
          <div className="max-w-2xl">
            <p className="m-0 text-sm font-extrabold tracking-widest uppercase">
              How verification works
            </p>
            <h2 id="trust-title" className="mt-1 text-3xl leading-tight font-bold text-balance md:text-4xl">
              Families can see who is a verified professional
            </h2>
            <p className="mt-3 text-lg leading-relaxed">
              Claims are reviewed by our team before a badge appears. Your answers, courses and care
              page link back to your profile.{" "}
              <Link to="/verification" className="font-bold underline underline-offset-4">
                Read how verification works
              </Link>
              .
            </p>
          </div>
          {!user && (
            <Button
              asChild
              size="pill"
              className="bg-join text-foreground hover:bg-join/90 max-md:w-full"
            >
              <Link
                to="/register?next=%2Fprofessionals"
                onClick={() =>
                  trackEvent("cta_click", { location: "professionals", label: "Join free" })
                }
              >
                Join free <span aria-hidden="true">&rarr;</span>
              </Link>
            </Button>
          )}
        </div>
      </section>
    </>
  );
}
