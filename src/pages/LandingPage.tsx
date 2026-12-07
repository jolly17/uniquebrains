import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import SEO from "@/components/SEO";
import { useAuth } from "@/context/AuthContext";
import { useDonationLink } from "@/hooks/useDonationLink";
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
    icon: "🧩",
    title: "Built for Neurodiversity",
    text: "Every feature designed with neurodivergent individuals in mind. Clear interfaces, consistent patterns, and supportive guidance.",
  },
  {
    icon: "💝",
    title: "Community-Driven",
    text: "Built by and for the neurodiverse community. Real experiences, real support, real connections.",
  },
  {
    icon: "🌟",
    title: "Celebrate Differences",
    text: 'We don\'t try to "fix" anyone. We celebrate neurodiversity and help everyone discover their unique strengths.',
  },
];

const SECTION = "px-8 py-20";
const SECTION_TITLE = "text-[2.5rem] text-(--text-primary) max-md:text-[2rem]";
const BIG_BTN =
  "inline-block cursor-pointer rounded-xl px-12 py-5 text-[1.25rem] font-bold transition-all duration-300 hover:-translate-y-0.5 max-md:w-full";
const PRODUCT_BTN =
  "block cursor-pointer rounded-xl px-8 py-4 text-center text-[1.125rem] font-bold transition-all duration-300 hover:-translate-y-0.5";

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

  const products = [
    {
      icon: "📚",
      title: "Learning Platform",
      hover: "hover:border-[#667eea]",
      text: "Anyone can teach, anyone can learn. Share your expertise or discover something new with instructors who celebrate unique learning styles. Free courses, genuine support, and a community that gets it.",
      primary: { to: "/courses", label: "Explore Courses" },
      secondary: {
        to: user ? "/courses/my-courses" : "/register?role=instructor",
        label: "Start Teaching",
      },
    },
    {
      icon: "💬",
      title: "Community",
      hover: "hover:border-[#8b5cf6]",
      text: "You're not alone in this journey. Connect with parents who've been there, share what works (and what doesn't), and find your people. Real talk, real support, zero judgment.",
      primary: { to: "/community", label: "Ask a Question" },
      secondary: { to: "/community", label: "Share a Tip" },
    },
    {
      icon: "📖",
      title: "Content",
      hover: "hover:border-[#06b6d4]",
      text: "Tired of explaining neurodiversity to family, teachers, and friends who just don't get it? Share our curated articles and resources—so they can finally understand your world without you having to repeat yourself.",
      primary: { to: "/content", label: "Browse Content" },
    },
    {
      icon: "🏥",
      title: "Care",
      hover: "hover:border-[#10b981]",
      text: "From diagnosis to college and beyond—find therapists, schools, and services that actually work. Navigate your care journey with our interactive roadmap.",
      primary: { to: "/care", label: "Explore Care Roadmap" },
    },
    {
      icon: "🎟️",
      title: "Benefits",
      hover: "hover:border-[#f59e0b]",
      text: "Free carer tickets, concessions and access discounts for travel, cinemas, theatres and days out. Every offer is checked against the company's own page, with what proof to bring and how to claim.",
      primary: { to: "/benefits", label: "Find Discounts" },
    },
  ];

  return (
    <>
      <SEO />
      <div className="m-0 w-full max-w-full p-0">
        {notice && (
          <div className="fixed top-20 left-1/2 z-[1000] max-w-[90%] -translate-x-1/2 rounded-lg border-2 border-[#ef4444] bg-[#fee2e2] px-6 py-4 shadow-[0_4px_6px_rgba(0,0,0,0.1)]">
            <p className="m-0 font-medium text-[#991b1b]">⚠️ {notice}</p>
          </div>
        )}

        <section className="relative overflow-hidden bg-[linear-gradient(135deg,#667eea_0%,#764ba2_50%,#f093fb_100%)] px-8 pt-20 pb-16 text-center text-white before:pointer-events-none before:absolute before:inset-0 before:bg-[radial-gradient(circle_at_20%_80%,rgba(255,255,255,0.1)_0%,transparent_50%),radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.1)_0%,transparent_50%),radial-gradient(circle_at_40%_40%,rgba(255,255,255,0.05)_0%,transparent_30%)] before:content-[''] max-md:px-6 max-md:pt-16 max-md:pb-12">
          <div className="relative z-1 mx-auto max-w-[900px] animate-rise-in">
            <h1 className="mb-4 animate-title-in text-[4rem] leading-[1.2] font-extrabold max-md:text-[2.5rem]">
              <span className="bg-linear-135 from-[#fbbf24] via-[#f59e0b] to-[#ec4899] bg-clip-text text-transparent [text-shadow:0_4px_12px_rgba(0,0,0,0.2)]">
                UniqueBrains
              </span>
            </h1>
            <p className="mb-6 text-[1.75rem] font-semibold opacity-95 max-md:text-[1.25rem]">
              Where the neurodiverse community connects and thrives
            </p>
            <p className="mx-auto mb-0 max-w-[700px] text-[1.25rem] leading-[1.8] opacity-90 max-md:text-[1rem]">
              A platform built for neurodivergent individuals and their families. Learn, connect,
              share, and find the care you need—all in one place.
            </p>
          </div>
        </section>

        <Link
          to="/benefits"
          className="block bg-[color:light-dark(#fef3c7,#2b2310)] px-6 py-3 text-center text-(--text-primary) hover:underline"
        >
          🎟️ Discounts and free carer tickets for disabled people and families.{" "}
          <strong>{user ? "See benefits" : "Sign in to see them"} →</strong>
        </Link>

        <section className={cn(SECTION, "bg-[color:light-dark(#f9fafb,#111827)]")}>
          <div className="mx-auto grid max-w-[1200px] grid-cols-[repeat(auto-fit,minmax(350px,1fr))] gap-10 max-md:grid-cols-1 max-md:gap-8">
            {products.map((p) => (
              <div
                key={p.title}
                className={cn(
                  "relative flex flex-col rounded-[1.25rem] border-2 border-transparent bg-white p-10 shadow-[0_4px_12px_rgba(0,0,0,0.08)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_24px_rgba(0,0,0,0.12)] dark:border-[#374151] dark:bg-[#1f2937]",
                  p.hover,
                  "dark:hover:border-[#6366f1]",
                )}
              >
                <div className="mb-6 text-[3.5rem]">{p.icon}</div>
                <h2 className="mb-4 text-[2rem] text-(--text-primary)">{p.title}</h2>
                <p className="mb-8 grow text-[1.125rem] leading-[1.7] text-(--text-secondary)">
                  {p.text}
                </p>
                <div className="flex flex-col gap-4 max-md:gap-3">
                  <Link
                    to={p.primary.to}
                    className={cn(
                      PRODUCT_BTN,
                      "bg-(image:--gradient-primary) text-white shadow-[0_4px_12px_rgba(102,126,234,0.3)] hover:shadow-[0_6px_20px_rgba(102,126,234,0.4)]",
                    )}
                  >
                    {p.primary.label}
                  </Link>
                  {p.secondary && (
                    <Link
                      to={p.secondary.to}
                      className={cn(
                        PRODUCT_BTN,
                        "border-2 border-[#667eea] bg-[color:light-dark(white,transparent)] text-[color:light-dark(#667eea,#a5b4fc)] hover:bg-[color:light-dark(#f5f7ff,rgb(102_126_234/0.15))]",
                      )}
                    >
                      {p.secondary.label}
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section
          className={cn(
            SECTION,
            "bg-[linear-gradient(135deg,light-dark(#fef3c7,rgb(251_191_36/0.08))_0%,light-dark(#fde68a,rgb(251_191_36/0.16))_100%)]",
          )}
        >
          <div className="mx-auto max-w-[800px] text-center">
            <h2 className={cn(SECTION_TITLE, "mb-6")}>Help Us Keep UniqueBrains Free</h2>
            <p className="mb-8 text-[1.25rem] text-(--text-secondary)">
              Running a platform takes resources—servers, development, and support. Your donation
              helps us:
            </p>
            <ul className="mx-auto my-8 max-w-[600px] list-none p-0 text-left">
              {SUPPORT_POINTS.map((point) => (
                <li key={point} className="mb-4 pl-0 text-[1.125rem] text-(--text-primary)">
                  ✅ {point}
                </li>
              ))}
            </ul>
            <div className="my-8 flex flex-wrap justify-center gap-6 max-md:flex-col max-md:items-stretch">
              <a
                href={donationLink}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  BIG_BTN,
                  "bg-[#ef4444] text-white shadow-[0_4px_12px_rgba(239,68,68,0.3)] hover:bg-[#dc2626] hover:shadow-[0_6px_20px_rgba(239,68,68,0.4)]",
                )}
              >
                Donate Now ❤️
              </a>
              <a
                href={VOLUNTEER}
                className={cn(
                  BIG_BTN,
                  "bg-[#10b981] text-white shadow-[0_4px_12px_rgba(16,185,129,0.3)] hover:bg-[#059669] hover:shadow-[0_6px_20px_rgba(16,185,129,0.4)]",
                )}
              >
                Volunteer Your Time
              </a>
            </div>
            <p className="mt-6 mb-8 text-[1.25rem] text-(--text-secondary) italic">
              Every contribution, no matter how small, makes a difference in a child's learning
              journey.
            </p>
          </div>
        </section>

        <section className={cn(SECTION, "bg-[color:light-dark(white,#111827)]")}>
          <div className="mx-auto max-w-[1200px]">
            <h2 className={cn(SECTION_TITLE, "mb-12 text-center")}>Why UniqueBrains?</h2>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-8 max-md:grid-cols-1">
              {WHY.map((w) => (
                <div
                  key={w.title}
                  className="rounded-2xl border-2 border-(--border-color) bg-(--background-light) p-8 text-center transition-all duration-300 hover:-translate-y-1 hover:border-(--primary-color) hover:shadow-[0_8px_24px_rgba(0,0,0,0.1)]"
                >
                  <div className="mb-4 text-[3rem]">{w.icon}</div>
                  <h3 className="mb-4 text-[1.5rem] text-(--text-primary)">{w.title}</h3>
                  <p className="text-[1rem] leading-[1.6] text-(--text-secondary)">{w.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          className={cn(
            SECTION,
            "bg-linear-135 from-[#667eea] to-[#764ba2] text-center text-white dark:bg-[#1f2937] dark:bg-none",
          )}
        >
          <div className="mx-auto max-w-[800px]">
            <h2 className="mb-4 text-[2.5rem] max-md:text-[2rem]">Ready to Join Our Community?</h2>
            <p className="mb-10 text-[1.25rem] opacity-90">
              Connect, learn, and thrive with UniqueBrains today.
            </p>
            <div className="flex flex-wrap justify-center gap-6 max-md:flex-col max-md:items-stretch">
              <Link
                to="/register"
                className={cn(
                  BIG_BTN,
                  "bg-white text-[#667eea] shadow-[0_4px_12px_rgba(0,0,0,0.15)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.2)]",
                )}
              >
                Sign Up Free
              </Link>
              <a
                href={VOLUNTEER}
                className={cn(
                  BIG_BTN,
                  "border-2 border-white bg-white/20 text-white hover:bg-white/30",
                )}
              >
                Volunteer Your Time
              </a>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
