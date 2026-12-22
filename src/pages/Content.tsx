import openBook from "@iconify-icons/fluent-emoji-flat/open-book";
import rainbow from "@iconify-icons/fluent-emoji-flat/rainbow";
import { Link } from "react-router-dom";

import { SharePanel, TopicPicker } from "@/components/article";
import Emoji from "@/components/Emoji";
import { PageField } from "@/components/page/PageField";
import SenseDetail from "@/components/SenseDetail";
import SEO from "@/components/SEO";
import { ARTICLES } from "@/data/articles";
import { SENSE_GROUPS } from "@/data/sensoryDifferences";
import { Card } from "@/components/ui/card";
import { TAP, TEXT_LINK } from "@/lib/styles";
import { useTopicParam } from "@/lib/topicParam";

const SENSES = SENSE_GROUPS.flatMap((g) => g.topics);

export default function Content() {
  const [sense, setSense] = useTopicParam("sense", SENSES, "sight");

  return (
    <>
      <SEO
        title="Neurodiversity Content & Resources | UniqueBrains"
        description="Curated articles and resources to help explain neurodiversity to family, teachers, and friends. Understanding autism, ADHD, dyslexia, and other neurodivergent conditions."
        keywords="neurodiversity explained, autism resources, ADHD information, understanding neurodivergence, sensory differences, neurodiversity education"
      />
      <PageField
        sectionId="content"
        title="Content and resources"
        description="Tired of explaining neurodiversity? Share our curated articles and resources with family, teachers, and friends—so they can finally understand your world."
        emojis={[
          { icon: openBook, className: "-top-6 -right-8 max-sm:opacity-25", size: 280 },
          { icon: rainbow, className: "right-80 -bottom-8 max-sm:hidden", size: 120 },
        ]}
      />

      <div className="mx-auto max-w-page px-6 pt-14 md:px-12">
        <div className="grid gap-8 md:grid-cols-3">
          {ARTICLES.map((a) => (
            <Card
              key={a.path}
              variant="panel"
              asChild
              className="group flex flex-col gap-3.5 p-7 transition-transform hover:-translate-y-1 calm:hover:translate-y-0"
            >
              <Link to={a.path} className="no-underline">
                <Emoji icon={a.emoji} size={48} />
                <h2 className="text-3xl leading-tight font-bold tracking-tight">{a.title}</h2>
                <p className="flex-1 text-lg text-muted-foreground">{a.description}</p>
                <span className="text-sm font-bold text-foreground/80 no-underline group-hover:text-foreground">
                  Read article
                </span>
              </Link>
            </Card>
          ))}
        </div>

        <SharePanel title="Content and resources" path="/content" className="mt-10" />
      </div>

      <section className="mx-auto max-w-page px-6 pt-14 pb-20 text-lg md:px-12">
        <div className="border-t border-border pt-12">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-6">
            <h2 className="text-4xl leading-tight font-bold tracking-tight">
              A look inside: sensory differences
            </h2>
            <Link to="/content/sensory-differences" className={`${TEXT_LINK} ${TAP}`}>
              Read the full article
            </Link>
          </div>
          <p className="mb-7 max-w-prose text-xl text-muted-foreground">
            Neurodivergent people may experience sensory input differently than neurotypical
            individuals. Select a sense below to explore how these differences appear in daily life.
          </p>
          <div className="mb-7 flex flex-wrap gap-x-10 gap-y-5">
            {SENSE_GROUPS.map((g) => (
              <TopicPicker
                key={g.title}
                title={g.title}
                topics={g.topics}
                value={sense}
                onChange={setSense}
              />
            ))}
          </div>
          <SenseDetail sense={sense} />
        </div>
      </section>
    </>
  );
}
