import { Fragment, useState } from "react";

import {
  ArticlePage,
  Block,
  Callout,
  Comparison,
  ComparisonCard,
  FeatureList,
  Note,
  TopicPicker,
} from "@/components/article";
import { TOPIC_DATA, TOPIC_GROUPS, type HygieneTopic } from "@/data/hygieneGuide";
import { tone } from "@/lib/tone";
import { CONTENT_PAGES } from "@/services/contentCommentService";

const SIDES = [
  { key: "sensory", icon: "🧠", color: "#E67E22", tint: "from-[#FFF8F0] to-[#FFECD2]" },
  { key: "cognitive", icon: "💡", color: "#2ECC71", tint: "from-[#F0FFF4] to-[#D4EDDA]" },
] as const;

const REMINDERS = [
  "Every child is different — adapt timelines and strategies to the individual, not the calendar.",
  "Regression is normal during stress, illness, or transitions — go back a step and rebuild.",
  'Model the behaviour yourself whenever possible — "watch me do it" is more powerful than "let me tell you."',
  "Celebrate small wins — each step forward is meaningful progress.",
  "Consult an occupational therapist for persistent sensory barriers and a behavioural specialist for cognitive strategies.",
  "Always approach these topics with dignity, patience, and respect for the individual's experience.",
];

export default function HygieneGuide() {
  const [topic, setTopic] = useState<HygieneTopic>("toilet");
  const data = TOPIC_DATA[topic];
  const group = TOPIC_GROUPS.find((g) => g.value === data.group)!;

  return (
    <ArticlePage
      compact
      title="🧼 Hygiene & Body Care Guide"
      intro="A practical guide for supporting autistic individuals through hygiene milestones. Every skill has both a sensory and cognitive component — both must be addressed for success. Select a topic below to explore challenges and strategies."
      commentsPage={CONTENT_PAGES.HYGIENE_GUIDE}
      commentsTitle="Share Your Tips & Experiences"
    >
      <div className="mb-9 flex items-center gap-4 rounded-2xl bg-linear-135 from-[#667eea] to-[#764ba2] px-7 py-5 text-white shadow-[0_6px_20px_rgba(102,126,234,0.3)] max-tablet:mb-7 max-tablet:flex-col max-tablet:px-6 max-tablet:py-[18px] max-tablet:text-center max-md:mb-6 max-md:gap-3 max-md:rounded-[14px] max-md:px-5 max-md:py-4 max-xs:mb-5 max-xs:rounded-xl max-xs:px-4 max-xs:py-3.5">
        <div className="shrink-0 text-[36px] max-md:text-[28px] max-xs:text-[24px]">⚖️</div>
        <div className="text-[15px] leading-[1.6] max-md:text-[14px] max-xs:text-[13px]">
          <strong className="mb-1 block text-[17px] max-md:text-[15px] max-xs:text-[14px]">
            Dual Approach Required
          </strong>
          Each hygiene skill requires addressing both sensory barriers (how things feel) and
          cognitive understanding (why and how). Success comes from tackling both sides together.
        </div>
      </div>

      {TOPIC_GROUPS.map((g) => (
        <TopicPicker
          key={g.value}
          title={g.title}
          color={g.color}
          colorTo={g.colorTo}
          topics={g.topics}
          value={topic}
          onChange={setTopic}
        />
      ))}

      <div
        style={tone(group.color, group.colorTo)}
        className="mb-7 flex items-center gap-4 rounded-2xl bg-linear-135 from-(--tone) to-(--tone-to) px-7 py-5 text-white max-tablet:flex-col max-tablet:text-center max-md:mb-[22px] max-md:gap-3 max-md:rounded-[14px] max-md:px-5 max-md:py-4 max-xs:mb-[18px] max-xs:rounded-xl max-xs:px-4 max-xs:py-3.5"
      >
        <div className="text-[36px] max-md:text-[28px] max-xs:text-[24px]">{data.icon}</div>
        <div>
          <h2 className="mt-0 mb-1 text-[22px] font-bold max-md:text-[18px] max-xs:text-[16px]">
            {data.title}
          </h2>
          <div className="flex flex-wrap gap-4 text-[14px] opacity-90 max-md:gap-3 max-md:text-[13px] max-xs:gap-2.5 max-xs:text-[12px]">
            <span className="flex items-center gap-1">{data.priority}</span>
            <span className="flex items-center gap-1">📅 {data.age}</span>
          </div>
        </div>
      </div>

      {data.steps.length > 0 && (
        <div className="mb-7 rounded-2xl border-2 border-[rgba(102,126,234,0.15)] bg-linear-135 from-[#F8F9FF] to-[#EEF0FF] p-6 max-md:mb-[22px] max-md:rounded-[14px] max-md:p-[18px] max-xs:mb-[18px] max-xs:rounded-xl max-xs:p-3.5 dark:border-border dark:bg-muted dark:bg-none">
          <h3 className="mt-0 mb-4 flex items-center gap-2 text-[18px] font-bold text-[#2C3744] max-md:mb-3.5 max-md:text-[16px] max-xs:mb-3 max-xs:text-[15px] dark:text-foreground">
            📋 Recommended Progression
          </h3>
          <div className="flex flex-wrap items-center justify-center gap-2 max-tablet:flex-col">
            {data.steps.map((step, i) => (
              <span key={step}>
                <span className="inline-flex items-center gap-2 rounded-xl border-2 border-[rgba(102,126,234,0.2)] bg-white px-[18px] py-3 text-[14px] font-semibold text-[#2C3744] shadow-[0_3px_10px_rgba(0,0,0,0.08)] max-md:rounded-[10px] max-md:px-3.5 max-md:py-2.5 max-md:text-[13px] max-xs:rounded-lg max-xs:px-3 max-xs:py-2 max-xs:text-[12px] dark:border-border dark:bg-card dark:text-foreground">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-linear-135 from-[#667eea] to-[#764ba2] text-[12px] font-bold text-white max-md:size-[22px] max-md:text-[11px] max-xs:size-5 max-xs:text-[10px]">
                    {i + 1}
                  </span>
                  {step}
                </span>
                {i < data.steps.length - 1 && (
                  <span className="mx-1 text-[20px] font-bold text-[#667eea] max-md:mx-0 max-md:text-[16px]">
                    →
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      )}

      <Comparison>
        {SIDES.map(({ key, tint, ...card }) => {
          const side = data[key];
          return (
            <ComparisonCard key={key} title={side.title} subtitle={side.subtitle} {...card}>
              <Block title="Common Challenges">
                <FeatureList items={side.challenges} />
              </Block>
              <Callout title="✅ Strategies That Help" tint={tint}>
                <FeatureList items={side.strategies} boxed />
              </Callout>
            </ComparisonCard>
          );
        })}
      </Comparison>

      <Note title="Important Reminders:">
        {REMINDERS.map((r, i) => (
          <Fragment key={r}>
            • {r}
            {i < REMINDERS.length - 1 && <br />}
          </Fragment>
        ))}
      </Note>
    </ArticlePage>
  );
}
