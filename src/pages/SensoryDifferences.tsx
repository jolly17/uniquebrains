import { useState } from "react";

import {
  ArticlePage,
  Block,
  Callout,
  Comparison,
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
    icon: "🔵",
    title: "Hyposensitivity (Under-responsive)",
    color: "#3498DB",
    colorTo: "#2980B9",
    tint: "from-[#EFF6FF] to-[#DBEAFE]",
  },
  {
    key: "hyper",
    icon: "🟣",
    title: "Hypersensitivity (Over-responsive)",
    color: "#9B59B6",
    colorTo: "#8E44AD",
    tint: "from-[#FAF5FF] to-[#F3E8FF]",
  },
] as const;

export default function SensoryDifferences() {
  const [sense, setSense] = useState<Sense>("sight");
  const definition = SENSE_DEFINITIONS[sense];

  return (
    <ArticlePage
      title="🌈 Sensory Differences in Neurodivergent Individuals"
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
        <div className="mb-8 rounded-2xl border-l-6 border-[#3498DB] bg-linear-135 from-[#E8F4F8] to-[#D4E9F2] px-7 py-5 text-[16px] leading-[1.6] text-[#2C3744] shadow-[0_4px_16px_rgba(52,152,219,0.1)] max-tablet:px-5 max-tablet:py-4 max-tablet:text-[15px] max-md:mb-6 max-md:rounded-xl max-md:border-l-4 max-md:px-[18px] max-md:py-3.5 max-md:text-[14px] max-xs:px-3.5 max-xs:py-3 max-xs:text-[13px] dark:bg-[#3498DB]/10 dark:bg-none dark:text-foreground">
          <strong className="text-[17px] text-[#2980B9] capitalize">{sense}:</strong> {definition}
        </div>
      )}

      <Comparison>
        {SIDES.map(({ key, tint, ...card }) => {
          const side = SENSE_DATA[sense][key];
          return (
            <ComparisonCard key={key} subtitle={side.subtitle} {...card}>
              <Block title="Common Experiences">
                <FeatureList items={side.characteristics} />
              </Block>
              <Block title="Real-World Examples" divided>
                <Pills items={side.examples} />
              </Block>
              <Callout title="💡 Helpful Accommodations" tint={tint}>
                <p className="m-0 text-[14px] leading-[1.7] text-[#2C3744] max-md:text-[13px] max-md:leading-[1.6] dark:text-foreground">
                  {side.accommodations}
                </p>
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
