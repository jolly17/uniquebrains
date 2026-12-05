import { useState } from "react";

import {
  ArticlePage,
  Block,
  Callout,
  Comparison,
  Definition,
  ComparisonCard,
  FeatureList,
  Note,
  Pills,
  TopicPicker,
} from "@/components/article";
import { SENSE_DATA, SENSE_DEFINITIONS, SENSE_GROUPS, type Sense } from "@/data/sensoryDifferences";
import { CONTENT_PAGES } from "@/services/contentCommentService";

const SIDES = [
  {
    key: "hypo",
    title: "Hyposensitivity (Under-responsive)",
  },
  {
    key: "hyper",
    title: "Hypersensitivity (Over-responsive)",
  },
] as const;

export default function SensoryDifferences() {
  const [sense, setSense] = useState<Sense>("sight");
  const definition = SENSE_DEFINITIONS[sense];

  return (
    <ArticlePage
      title="Sensory Differences in Neurodivergent Individuals"
      intro="Neurodivergent people may experience sensory input differently than neurotypical individuals. This can manifest as hyposensitivity (under-responsiveness) or hypersensitivity (over-responsiveness) to sensory stimuli. Select a sense below to explore how these differences appear in daily life."
      commentsPage={CONTENT_PAGES.SENSORY_DIFFERENCES}
      commentsTitle="Share Your Sensory Experience"
    >
      {SENSE_GROUPS.map((g) => (
        <TopicPicker
          key={g.title}
          title={g.title}
          topics={g.topics}
          value={sense}
          onChange={setSense}
        />
      ))}

      {definition && (
        <Definition>
          <strong className="text-(--ink) capitalize">{sense}:</strong> {definition}
        </Definition>
      )}

      <Comparison>
        {SIDES.map(({ key, ...card }) => {
          const side = SENSE_DATA[sense][key];
          return (
            <ComparisonCard key={key} subtitle={side.subtitle} {...card}>
              <Block title="Common Experiences">
                <FeatureList items={side.characteristics} />
              </Block>
              <Block title="Real-World Examples" divided>
                <Pills items={side.examples} />
              </Block>
              <Callout title="Helpful Accommodations">
                <p className="m-0 text-base leading-[1.7] text-(--ink)">{side.accommodations}</p>
              </Callout>
            </ComparisonCard>
          );
        })}
      </Comparison>

      <Note title="Important Note:">
        Sensory processing differences exist on a spectrum, and every neurodivergent person's
        experience is unique. Some individuals may be hypersensitive to certain stimuli while
        hyposensitive to others. These differences are neurological variations, not behavioral
        choices. Understanding and accommodating sensory needs can significantly improve quality of
        life and reduce sensory overload or seeking behaviors. If you recognize these patterns in
        yourself or someone you care about, consider consulting with an occupational therapist who
        specializes in sensory processing.
      </Note>
    </ArticlePage>
  );
}
