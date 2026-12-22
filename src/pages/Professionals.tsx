import graduationCap from "@iconify-icons/fluent-emoji-flat/graduation-cap";
import pushpin from "@iconify-icons/fluent-emoji-flat/round-pushpin";
import stethoscope from "@iconify-icons/fluent-emoji-flat/stethoscope";
import { Link } from "react-router-dom";
import { CalloutBand, ChoiceCardGrid, type ChoiceCard } from "@/components/page";
import SEO from "@/components/SEO";
import { useAuth } from "@/context/AuthContext";
import { DISPLAY, TAP, TEXT_LINK } from "@/lib/styles";
import { trackEvent } from "@/utils/analytics";
import { cn } from "cn";

// same three-card shape as the home page, in the colours of courses, community and care
const CHOICES: ChoiceCard[] = [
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
    blurb: "Claim your existing care listing or create a new one, and keep your details up to date.",
    action: "Claim your listing",
    to: "/professional/apply",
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

      <section className="relative overflow-hidden" aria-labelledby="pro-hero">
        <div className="relative mx-auto max-w-page px-6 py-8 md:px-12 md:py-10">
          <Link to="/" className={cn(TAP, "group relative mb-4 inline-flex items-center gap-1.5 no-underline")}>
            <span aria-hidden="true">&larr;</span>
            <span className={cn(TEXT_LINK, "group-hover:decoration-4")}>Back to the main page</span>
          </Link>
          <div className="md:grid md:grid-cols-[1fr_240px] md:items-center md:gap-8 lg:grid-cols-[1fr_320px]">
            <div className="relative max-w-3xl">
              <h1 id="pro-hero" className={DISPLAY}>
                Reach the families who need you
              </h1>
              <p className="mt-7 max-w-[42ch] text-xl leading-relaxed text-muted-foreground md:text-2xl">
                UniqueBrains is a free, trusted space for neurodivergent people and their families.
                Share your expertise in the way that suits you.
              </p>
            </div>
            <img
              src="/Uniquebrains-mascot.png"
              alt=""
              className="pointer-events-none hidden w-full rotate-6 animate-drift transition-transform duration-500 motion-reduce:animate-none md:block calm:w-48 calm:justify-self-end calm:animate-none focus-mode:hidden"
            />
          </div>

          <ChoiceCardGrid
            heading="How would you like to take part?"
            choices={CHOICES}
            onSelect={(c) =>
              trackEvent("cta_click", { location: "professionals", label: c.headline })
            }
          />
        </div>
      </section>

      <CalloutBand
        id="trust-title"
        eyebrow="How verification works"
        title="Families can see who is a verified professional"
        cta={
          user
            ? undefined
            : {
                label: "Join free",
                to: "/register?next=%2Fprofessionals",
                onClick: () =>
                  trackEvent("cta_click", { location: "professionals", label: "Join free" }),
              }
        }
      >
        Claims are reviewed by our team before a badge appears. Your answers, courses and care
        page link back to your profile.{" "}
        <Link to="/verification" className="font-bold underline underline-offset-4">
          Read how verification works
        </Link>
        .
      </CalloutBand>
    </>
  );
}
