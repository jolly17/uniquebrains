import { ArrowRight, Brain, Ear, Sparkle } from "@phosphor-icons/react";
import { Link } from "react-router-dom";

import PageHero from "@/components/PageHero";
import SEO from "@/components/SEO";
import { PRESS } from "@/lib/styles";
import { cn } from "@/lib/utils";

const ARTICLES = [
  {
    path: "/content/neurodiversity",
    Icon: Brain,
    title: "Understanding Neurodiversity",
    description:
      "Explore how neurotypical and neurodivergent individuals experience different aspects of cognition and daily life.",
  },
  {
    path: "/content/sensory-differences",
    Icon: Ear,
    title: "Sensory Differences",
    description:
      "Learn about hyposensitivity and hypersensitivity across all eight senses in neurodivergent individuals.",
  },
  {
    path: "/content/hygiene-guide",
    Icon: Sparkle,
    title: "Hygiene & Body Care Guide",
    description:
      "A practical guide for supporting autistic individuals through hygiene milestones with sensory and cognitive strategies.",
  },
];

export default function Content() {
  return (
    <>
      <SEO
        title="Neurodiversity Content & Resources | UniqueBrains"
        description="Curated articles and resources to help explain neurodiversity to family, teachers, and friends. Understanding autism, ADHD, dyslexia, and other neurodivergent conditions."
        keywords="neurodiversity explained, autism resources, ADHD information, understanding neurodivergence, sensory differences, neurodiversity education"
      />
      <div>
        <PageHero
          title="Content & Resources"
          subtitle="Tired of explaining neurodiversity? Share our curated articles and resources with family, teachers, and friends—so they can finally understand your world."
        />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {ARTICLES.map(({ path, title, description, Icon }) => (
            <Link key={path} to={path} className={cn(PRESS, "flex h-full flex-col gap-4 p-6")}>
              <span className="grid size-12 place-items-center rounded-xl bg-(--sec-tint) text-(--sec)">
                <Icon weight="duotone" size={28} />
              </span>
              <h2 className="text-[1.375rem]">{title}</h2>
              <p className="text-base leading-[1.7] text-(--muted-ink)">{description}</p>
              <span className="mt-auto flex items-center gap-2 pt-2 text-base font-extrabold text-(--sec)">
                Read article <ArrowRight weight="bold" size={16} />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
