import {
  ArticlePage,
  Block,
  Comparison,
  ComparisonCard,
  FeatureList,
  Note,
  Pills,
  TopicPicker,
  Toolbar,
} from "@/components/article";
import { DOMAIN_DATA, DOMAINS } from "@/data/neurodiversity";
import { CONTENT_PAGES } from "@/services/contentCommentService";
import { useTopicParam } from "@/lib/topicParam";

const SIDES = [
  { key: "neurotypical", title: "Neurotypical experience", field: "bg-courses" },
  { key: "neurodivergent", title: "Neurodivergent experience", field: "bg-benefits" },
] as const;

export default function Neurodiversity() {
  const [domain, setDomain] = useTopicParam("domain", DOMAINS, "social");

  return (
    <ArticlePage
      title="Neurodiversity experience comparison"
      intro="Explore how neurotypical and neurodivergent individuals experience different aspects of cognition and daily life. Select a domain below to learn about the unique characteristics and strengths of each experience."
      path="/content/neurodiversity"
      commentsPage={CONTENT_PAGES.NEURODIVERSITY}
      commentsTitle="Share your experience"
    >
      <Toolbar>
        <TopicPicker topics={DOMAINS} value={domain} onChange={setDomain} />
      </Toolbar>

      <Comparison>
        {SIDES.map(({ key, ...card }) => {
          const side = DOMAIN_DATA[domain][key];
          return (
            <ComparisonCard key={key} {...card}>
              <Block title="Characteristics">
                <FeatureList items={side.characteristics} />
              </Block>
              <Block title="Key strengths" divided>
                <Pills items={side.strengths} />
              </Block>
            </ComparisonCard>
          );
        })}
      </Comparison>

      <Note title="Important note">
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
