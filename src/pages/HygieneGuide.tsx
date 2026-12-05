import { CalendarCheck, Info, WarningCircle } from "@phosphor-icons/react";
import { Fragment, useState } from "react";

import {
  ArticlePage,
  Block,
  Callout,
  Comparison,
  Definition,
  Pictogram,
  ComparisonCard,
  FeatureList,
  Note,
  TopicPicker,
} from "@/components/article";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { SHEET } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { TOPIC_DATA, TOPIC_GROUPS, type HygieneTopic } from "@/data/hygieneGuide";
import { CONTENT_PAGES } from "@/services/contentCommentService";

// main used red/yellow/orange dots for urgency
const PRIORITY_ICON = (p: string) =>
  p === "Important" ? (
    <Info weight="duotone" size={18} className="text-(--sun)" aria-hidden />
  ) : p === "Plan Ahead" ? (
    <CalendarCheck weight="duotone" size={18} className="text-(--sec)" aria-hidden />
  ) : (
    <WarningCircle weight="duotone" size={18} className="text-(--danger)" aria-hidden />
  );

const SIDES = [{ key: "sensory" }, { key: "cognitive" }] as const;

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

  return (
    <ArticlePage
      compact
      title="Hygiene & Body Care Guide"
      intro="A practical guide for supporting autistic individuals through hygiene milestones. Every skill has both a sensory and cognitive component — both must be addressed for success. Select a topic below to explore challenges and strategies."
      commentsPage={CONTENT_PAGES.HYGIENE_GUIDE}
      commentsTitle="Share Your Tips & Experiences"
    >
      <Definition>
        <strong className="mb-1 block text-lg">Dual Approach Required</strong>
        Each hygiene skill requires addressing both sensory barriers (how things feel) and cognitive
        understanding (why and how). Success comes from tackling both sides together.
      </Definition>

      {TOPIC_GROUPS.map((g) => (
        <TopicPicker
          key={g.value}
          title={g.title}
          topics={g.topics}
          value={topic}
          onChange={setTopic}
        />
      ))}

      <Card className={cn(SHEET, "mb-7 flex-row items-center gap-4 p-6 shadow-none")}>
        <div className="grid size-14 shrink-0 place-items-center rounded-xl bg-(--sec-tint) text-(--sec)">
          <Pictogram name={data.icon} size={32} />
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="text-[1.375rem]">{data.title}</h2>
          <div className="flex flex-wrap items-center gap-3 text-base text-(--muted-ink)">
            <Badge
              variant="outline"
              className="gap-1.5 border-(--sec) px-3 py-1 text-base text-(--ink)"
            >
              {PRIORITY_ICON(data.priority)}
              {data.priority}
            </Badge>
            <span>Age: {data.age}</span>
          </div>
        </div>
      </Card>

      {data.steps.length > 0 && (
        <Card className={cn(SHEET, "mb-7 gap-4 p-6 shadow-none")}>
          <h3 className="text-[1.125rem]">Recommended Progression</h3>
          <ol className="flex flex-wrap items-center gap-2">
            {data.steps.map((step, i) => (
              <li key={step} className="flex items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-xl bg-(--surface-2) px-4 py-2.5 text-base font-semibold text-(--ink)">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-(--sec) text-sm font-bold text-white">
                    {i + 1}
                  </span>
                  {step}
                </span>
                {i < data.steps.length - 1 && (
                  <span className="text-xl font-bold text-(--sec)">→</span>
                )}
              </li>
            ))}
          </ol>
        </Card>
      )}

      <Comparison>
        {SIDES.map(({ key, ...card }) => {
          const side = data[key];
          return (
            <ComparisonCard key={key} title={side.title} subtitle={side.subtitle} {...card}>
              <Block title="Common Challenges">
                <FeatureList items={side.challenges} />
              </Block>
              <Callout title="Strategies That Help">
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
