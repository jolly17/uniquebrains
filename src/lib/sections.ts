import type { IconifyIcon } from "@iconify/react";
import admissionTickets from "@iconify-icons/fluent-emoji-flat/admission-tickets";
import backpack from "@iconify-icons/fluent-emoji-flat/backpack";
import openBook from "@iconify-icons/fluent-emoji-flat/open-book";
import speechBalloon from "@iconify-icons/fluent-emoji-flat/speech-balloon";
import sunflower from "@iconify-icons/fluent-emoji-flat/sunflower";

export type SectionId = "courses" | "community" | "content" | "care" | "benefits";

export type Section = {
  id: SectionId;
  label: string;
  path: string;
  // home page tile, "what do you need today?"
  verb: string;
  emoji: IconifyIcon;
  // bg class for the section's colour band, written out so tailwind can see it
  field: string;
  title: string;
  about: string;
  cta: { label: string; to: string };
  secondary?: { label: string; to: string };
  // the three big choices on the home page. these are also the only header links, every other section lives in the footer
  home?: { headline: string; blurb: string; action: string };
  footerLabel?: string;
};

// one entry per section. nav, footer, home tiles and page bands all read this, so reordering here reorders the site
export const SECTIONS: Section[] = [
  {
    id: "community",
    label: "Community",
    path: "/community",
    verb: "Ask other parents",
    emoji: speechBalloon,
    field: "bg-community",
    title: "Community",
    about:
      "You're not alone in this journey. Connect with parents who've been there, share what works (and what doesn't), and find your people. Real talk, real support, zero judgment.",
    cta: { label: "Ask a question", to: "/community" },
    home: {
      headline: "Connect",
      blurb: "Ask questions, share what works, and find your people. No judgment.",
      action: "Join the community",
    },
  },
  {
    id: "care",
    label: "Care",
    path: "/care",
    verb: "Find care",
    emoji: sunflower,
    field: "bg-care",
    title: "Care",
    about:
      "From diagnosis to college and beyond, find therapists, schools, and services that actually work. Navigate your care journey with our interactive roadmap.",
    cta: { label: "Explore the care roadmap", to: "/care" },
    home: {
      headline: "Explore",
      blurb: "Find therapists, schools and services on an interactive care roadmap.",
      action: "Explore care",
    },
  },
  {
    id: "courses",
    label: "Courses",
    path: "/courses",
    verb: "Learn something",
    emoji: backpack,
    field: "bg-courses",
    title: "Learning platform",
    about:
      "Anyone can teach, anyone can learn. Share your expertise or discover something new with instructors who celebrate unique learning styles. Free courses, genuine support, and a community that gets it.",
    cta: { label: "Explore courses", to: "/courses" },
    secondary: { label: "Start teaching", to: "/teach/create-course" },
    home: {
      headline: "Learn",
      blurb: "Free courses taught by people who celebrate different ways of learning.",
      action: "Browse courses",
    },
  },
  {
    id: "content",
    label: "Content",
    path: "/content",
    verb: "Read and share",
    emoji: openBook,
    field: "bg-content",
    title: "Content",
    about:
      "Tired of explaining neurodiversity to family, teachers, and friends who just don't get it? Share our curated articles and resources, so they can finally understand your world without you having to repeat yourself.",
    cta: { label: "Browse content", to: "/content" },
    footerLabel: "Content and resources",
  },
  {
    id: "benefits",
    label: "Benefits",
    path: "/benefits",
    verb: "Find discounts",
    emoji: admissionTickets,
    field: "bg-benefits",
    title: "Benefits",
    about:
      "Free carer tickets, concessions and access discounts for travel, cinemas, theatres and days out. Every offer is checked against the company's own page, with what proof to bring and how to claim.",
    cta: { label: "Find discounts", to: "/benefits" },
    footerLabel: "Benefits and discounts",
  },
];

export const section = (id: SectionId) => SECTIONS.find((s) => s.id === id)!;
