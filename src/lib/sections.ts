import { Article, BookOpenText, ChatsCircle, FirstAidKit } from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";

export type Section = "courses" | "community" | "content" | "care";

export type SectionDef = {
  key: Section;
  to: string;
  label: string;
  verb: string;
  icon: Icon;
  title: string;
  about: string;
  cta: { to: string; label: string };
};

// one entry per section, nav, home board and page header all read this
export const SECTIONS: SectionDef[] = [
  {
    key: "courses",
    to: "/courses",
    label: "Courses",
    verb: "Learn something",
    icon: BookOpenText,
    title: "Learning Platform",
    about:
      "Anyone can teach, anyone can learn. Share your expertise or discover something new with instructors who celebrate unique learning styles. Free courses, genuine support, and a community that gets it.",
    cta: { to: "/courses", label: "Explore Courses" },
  },
  {
    key: "community",
    to: "/community",
    label: "Community",
    verb: "Ask other parents",
    icon: ChatsCircle,
    title: "Community",
    about:
      "You're not alone in this journey. Connect with parents who've been there, share what works (and what doesn't), and find your people. Real talk, real support, zero judgment.",
    cta: { to: "/community", label: "Ask a Question" },
  },
  {
    key: "content",
    to: "/content",
    label: "Content",
    verb: "Read and share",
    icon: Article,
    title: "Content",
    about:
      "Tired of explaining neurodiversity to family, teachers, and friends who just don't get it? Share our curated articles and resources—so they can finally understand your world without you having to repeat yourself.",
    cta: { to: "/content", label: "Browse Content" },
  },
  {
    key: "care",
    to: "/care",
    label: "Care",
    verb: "Find care",
    icon: FirstAidKit,
    title: "Care",
    about:
      "From diagnosis to college and beyond—find therapists, schools, and services that actually work. Navigate your care journey with our interactive roadmap.",
    cta: { to: "/care", label: "Explore Care Roadmap" },
  },
];

// the learn/teach portals are part of courses
export function sectionFor(path: string): Section | undefined {
  if (/^\/(courses|learn|teach|instructor)/.test(path)) return "courses";
  return SECTIONS.find((s) => path.startsWith(s.to))?.key;
}
