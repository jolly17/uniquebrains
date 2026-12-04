import { useState } from "react";

import {
  ArticlePage,
  Block,
  Comparison,
  ComparisonCard,
  FeatureList,
  Note,
  Pills,
  TopicPicker,
} from "@/components/article";
import { DOMAIN_DATA, DOMAINS, type Domain } from "@/data/neurodiversity";
import { CONTENT_PAGES } from "@/services/contentCommentService";

const SIDES = [
  {
    key: "neurotypical",
    icon: "🔵",
    title: "Neurotypical Experience",
    color: "#4ECDC4",
    colorTo: "#44A08D",
  },
  {
    key: "neurodivergent",
    icon: "🟣",
    title: "Neurodivergent Experience",
    color: "#9B59B6",
    colorTo: "#8E44AD",
  },
] as const;

export default function Neurodiversity() {
  const [domain, setDomain] = useState<Domain>("social");

  return (
    <ArticlePage
      title="🧠 Neurodiversity Experience Comparison"
      intro="Explore how neurotypical and neurodivergent individuals experience different aspects of cognition and daily life. Select a domain below to learn about the unique characteristics and strengths of each experience."
      commentsPage={CONTENT_PAGES.NEURODIVERSITY}
      commentsTitle="Share Your Experience"
    >
      <TopicPicker topics={DOMAINS} value={domain} onChange={setDomain} />

      <Comparison>
        {SIDES.map(({ key, ...card }) => {
          const side = DOMAIN_DATA[domain][key];
          return (
            <ComparisonCard key={key} {...card}>
              <Block title="Characteristics">
                <FeatureList items={side.characteristics} />
              </Block>
              <Block title="Key Strengths" divided>
                <Pills items={side.strengths} />
              </Block>
            </ComparisonCard>
          );
        })}
      </Comparison>

      <Note title="Important Note:">
        This comparison represents general patterns in brain processing styles. Every brain is
        unique, and neurodivergence encompasses a wide spectrum including ADHD, autism, dyslexia,
        and more. These differences are variations in human neurology, not deficits. Many
        neurodivergent individuals experience strengths such as enhanced pattern recognition,
        creative problem-solving, hyperfocus abilities, and unique perspectives that contribute
        valuable diversity to our world. Both neurotypical and neurodivergent experiences have
        inherent value and strengths.
      </Note>
    </ArticlePage>
  );
}
