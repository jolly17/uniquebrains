import { Link } from "react-router-dom";

import PageHero from "@/components/PageHero";
import SEO from "@/components/SEO";

const ARTICLES = [
  {
    path: "/content/neurodiversity",
    title: "🧠 Understanding Neurodiversity",
    description:
      "Explore how neurotypical and neurodivergent individuals experience different aspects of cognition and daily life.",
  },
  {
    path: "/content/sensory-differences",
    title: "🌈 Sensory Differences",
    description:
      "Learn about hyposensitivity and hypersensitivity across all eight senses in neurodivergent individuals.",
  },
  {
    path: "/content/hygiene-guide",
    title: "🧼 Hygiene & Body Care Guide",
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
      <div className="min-h-screen bg-(--color-off-white)">
        <PageHero
          title="📖 Content & Resources"
          subtitle="Tired of explaining neurodiversity? Share our curated articles and resources with family, teachers, and friends—so they can finally understand your world."
        />
        <div className="mx-auto max-w-[1200px] px-5 py-10 max-tablet:py-[30px] max-md:px-4 max-md:py-6 max-xs:px-3 max-xs:py-5">
          <div className="mx-auto grid max-w-[900px] grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-8 max-tablet:max-w-full max-tablet:gap-6 max-md:grid-cols-1 max-md:gap-5">
            {ARTICLES.map((a) => (
              <Link
                key={a.path}
                to={a.path}
                data-slot="article-card"
                className="group relative block overflow-hidden rounded-2xl bg-white p-10 shadow-[0_10px_30px_rgba(0,0,0,0.2)] transition-all duration-300 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-(image:--gradient-primary) before:content-[''] hover:-translate-y-2 hover:shadow-(--shadow-card-hover) max-tablet:p-8 max-md:p-6 max-xs:rounded-xl max-xs:p-5 dark:bg-card"
              >
                <h2 className="mb-4 text-[1.75rem] font-bold text-(--text-primary) max-tablet:text-[1.5rem] max-md:text-[1.35rem] max-xs:mb-3 max-xs:text-[1.2rem]">
                  {a.title}
                </h2>
                <p className="mb-6 text-[1rem] leading-[1.8] text-(--text-secondary) max-md:mb-4 max-md:text-[0.95rem] max-xs:text-[0.9rem] max-xs:leading-[1.5]">
                  {a.description}
                </p>
                <div className="text-right text-[1.5rem] font-bold text-(--color-indigo) transition-transform duration-200 group-hover:translate-x-2 max-md:text-[1.25rem]">
                  →
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
