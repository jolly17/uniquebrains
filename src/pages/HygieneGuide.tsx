import {
  ArticlePage,
  Block,
  Callout,
  Comparison,
  ComparisonCard,
  FeatureList,
  Note,
  Toolbar,
  TopicPicker,
} from "@/components/article";
import { TOPIC_DATA, TOPIC_GROUPS } from "@/data/hygieneGuide";
import { Card } from "@/components/ui/card";
import { cn } from "cn";
import { CONTENT_PAGES } from "@/services/contentCommentService";
import { useTopicParam } from "@/lib/topicParam";

const TOPICS = TOPIC_GROUPS.flatMap((g) => g.topics);

const SIDES = [
  { key: "sensory", field: "bg-care" },
  { key: "cognitive", field: "bg-community" },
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
  const [topic, setTopic] = useTopicParam("topic", TOPICS, "toilet");
  const data = TOPIC_DATA[topic];
  const group = TOPIC_GROUPS.find((g) => g.value === data.group)!;

  return (
    <ArticlePage
      title="Hygiene and body care guide"
      intro="A practical guide for supporting autistic individuals through hygiene milestones. Every skill has both a sensory and cognitive component — both must be addressed for success. Select a topic below to explore challenges and strategies."
      path="/content/hygiene-guide"
      commentsPage={CONTENT_PAGES.HYGIENE_GUIDE}
      commentsTitle="Share your tips and experiences"
    >
      <Card variant="panel" className="mb-10 flex items-center gap-5 px-7 py-5">
        <span aria-hidden className="text-4xl">
          ⚖️
        </span>
        <p>
          <strong className="block text-[1.1em]">Dual approach required</strong>
          Each hygiene skill requires addressing both sensory barriers (how things feel) and
          cognitive understanding (why and how). Success comes from tackling both sides together.
        </p>
      </Card>

      <Toolbar>
        {TOPIC_GROUPS.map((g) => (
          <TopicPicker
            key={g.value}
            title={g.title}
            heading="h2"
            topics={g.topics}
            value={topic}
            onChange={setTopic}
          />
        ))}
      </Toolbar>

      <Card variant="panel" className={cn("mb-8 flex items-center gap-5 px-7 py-5", group.field)}>
        <span aria-hidden className="text-4xl">
          {data.icon}
        </span>
        <div>
          <h2 className="text-3xl font-bold tracking-tight">{data.title}</h2>
          <div className="mt-1 flex flex-wrap gap-x-6 text-base font-semibold">
            <span>{data.priority}</span>
            <span>📅 {data.age}</span>
          </div>
        </div>
      </Card>

      {data.steps.length > 0 && (
        <Card variant="panel" className="mb-8 p-6">
          <h3 className="mb-4 text-2xl font-bold">Recommended progression</h3>
          <ol className="flex flex-wrap gap-3">
            {data.steps.map((step, i) => (
              <li
                key={step}
                className="flex items-center gap-2.5 rounded-full border border-border bg-muted py-2 pr-5 pl-2 text-base font-bold"
              >
                <span className="flex size-7 items-center justify-center rounded-full bg-primary text-sm text-primary-foreground">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </Card>
      )}

      <Comparison>
        {SIDES.map(({ key, field }) => {
          const side = data[key];
          return (
            <ComparisonCard key={key} field={field} title={side.title} subtitle={side.subtitle}>
              <Block title="Common challenges">
                <FeatureList items={side.challenges} />
              </Block>
              <Callout title="Strategies that help">
                <FeatureList items={side.strategies} />
              </Callout>
            </ComparisonCard>
          );
        })}
      </Comparison>

      <Note title="Important reminders">
        <FeatureList items={REMINDERS} />
      </Note>
    </ArticlePage>
  );
}
