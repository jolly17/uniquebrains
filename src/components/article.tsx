import raisingHands from "@iconify-icons/fluent-emoji-flat/raising-hands";
import { createContext, useContext, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import ContentComments from "@/components/ContentComments";
import Emoji from "@/components/Emoji";
import { PageField } from "@/components/page/PageField";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ARTICLES } from "@/data/articles";
import { HEADING, TAP, TEXT_LINK } from "@/lib/styles";
import { cn } from "cn";
import { trackEvent } from "@/utils/analytics";

const SITE = "https://uniquebrains.org";

export type Topic<T extends string = string> = { value: T; label: string; icon: string };

// text size for the article body, set by the toolbar
const Size = createContext<{ large: boolean; setLarge: (v: boolean) => void }>({
  large: false,
  setLarge: () => {},
});

export function ArticlePage({
  title,
  intro,
  path,
  commentsPage,
  commentsTitle,
  children,
}: {
  title: string;
  intro: string;
  path: string;
  commentsPage: string;
  commentsTitle: string;
  children: ReactNode;
}) {
  const [large, setLarge] = useState(false);
  const more = ARTICLES.filter((a) => a.path !== path);

  return (
    <Size.Provider value={{ large, setLarge }}>
      <SEO
        title={`${title} | UniqueBrains`}
        description={intro.slice(0, 200)}
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: title,
          description: intro.slice(0, 200),
          url: `${SITE}${path}`,
          publisher: {
            "@type": "Organization",
            name: "UniqueBrains",
            url: SITE,
          },
        }}
      />
      <PageField
        sectionId="content"
        title={title}
        description={intro}
        breadcrumbs={[{ label: "Content", path: "/content" }, { label: title }]}
      />

      <div
        className={cn(
          "mx-auto max-w-page px-6 pt-14 pb-10 leading-relaxed transition-[font-size] md:px-12",
          large ? "text-2xl" : "text-lg md:text-xl",
        )}
      >
        <SharePanel title={title} path={path} className="mb-12" />
        {children}
        <ContentComments contentPage={commentsPage} title={commentsTitle} />
      </div>

      <section className="mx-auto max-w-page border-t border-border px-6 pt-10 pb-20 md:px-12">
        <h2 className="mb-6 text-3xl font-bold tracking-tight">More to read and share</h2>
        <div className="grid max-w-4xl gap-7 md:grid-cols-2">
          {more.map((a) => (
            <Card key={a.path} variant="panel" asChild className="group flex items-start gap-4 p-6">
              <Link to={a.path}>
                <Emoji icon={a.emoji} size={44} />
                <span className="flex flex-col gap-1.5">
                  <strong className="text-xl">{a.title}</strong>
                  <span className="text-base text-muted-foreground">{a.description}</span>
                  <span className="text-sm font-bold text-foreground/80 no-underline group-hover:text-foreground">
                    Read article
                  </span>
                </span>
              </Link>
            </Card>
          ))}
        </div>
      </section>
    </Size.Provider>
  );
}

// copy link or email it, for sending to family and teachers
export function SharePanel({
  title,
  path,
  className,
}: {
  title: string;
  path: string;
  className?: string;
}) {
  const url = `${SITE}${path}`;
  const track = (method: string) => trackEvent("share", { content_type: "article", method });
  const copy = () => {
    track("copy_link");
    navigator.clipboard
      .writeText(url)
      .then(() => toast.success("Link copied"))
      .catch(() => toast.error("Couldn't copy the link"));
  };

  return (
    <Card variant="panel" asChild className={cn("p-5 text-lg sm:p-6", className)}>
      <Collapsible>
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-5">
          <Emoji icon={raisingHands} size={48} />
          <div className="min-w-0 flex-1">
            <strong className="block text-xl sm:text-2xl">
              Share this with family or teachers
            </strong>
            <span className="text-muted-foreground">
              So they can understand without you having to explain it again.
            </span>
          </div>
          <CollapsibleTrigger asChild>
            <Button size="pill">Share</Button>
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent className="mt-5 flex flex-wrap items-center gap-7 border-t border-border pt-4">
          <Button type="button" onClick={copy} variant="text">
            Copy link
          </Button>
          <a
            href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`}
            className={`${TEXT_LINK} ${TAP}`}
            onClick={() => track("email")}
          >
            Email it
          </a>
          <span className="text-base break-all text-muted-foreground">
            {url.replace("https://", "")}
          </span>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}

const SIZES = [
  { value: "default", label: "Default" },
  { value: "larger", label: "Larger" },
];

// pickers on the left, text size on the right
export function Toolbar({ children }: { children: ReactNode }) {
  const { large, setLarge } = useContext(Size);
  return (
    <div className="mb-9 flex flex-wrap items-start justify-between gap-6">
      <div className="flex flex-wrap gap-x-10 gap-y-5">{children}</div>
      <div className="flex items-center gap-3">
        <span className="text-base font-semibold text-muted-foreground">Text size</span>
        <ToggleGroup
          type="single"
          aria-label="Text size"
          value={large ? "larger" : "default"}
          onValueChange={(v) => v && setLarge(v === "larger")}
          className={PICKER}
        >
          {SIZES.map((s) => (
            <ToggleGroupItem
              key={s.value}
              value={s.value}
              variant="chip"
              className={cn(ITEM, "text-base")}
            >
              {s.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
    </div>
  );
}

// a row of single-select chips. with a title it's one labelled group, several groups can share one value
export function TopicPicker<T extends string>({
  title,
  heading: Heading = "h3",
  topics,
  value,
  onChange,
}: {
  title?: string;
  heading?: "h2" | "h3";
  topics: Topic<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const mine = topics.some((t) => t.value === value) ? value : "";
  return (
    <div role="group" aria-label={title}>
      {title && <Heading className="mb-2.5 text-xl font-bold">{title}</Heading>}
      <ToggleGroup
        type="single"
        value={mine}
        onValueChange={(v) => v && onChange(v as T)}
        className={PICKER}
      >
        {topics.map((t) => (
          <ToggleGroupItem
            key={t.value}
            value={t.value}
            variant="chip"
            className={cn(ITEM, "text-lg")}
          >
            <span aria-hidden>{t.icon}</span>
            {t.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}

export function Comparison({ children }: { children: ReactNode }) {
  return <div className="mb-12 grid grid-cols-1 gap-8 lg:grid-cols-2">{children}</div>;
}

// the card's colour, read by the pills inside it
const Field = createContext("bg-muted");

export function ComparisonCard({
  field,
  title,
  subtitle,
  children,
}: {
  field: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <Field.Provider value={field}>
      <Card variant="panel" className="p-5 sm:p-8">
        <div className="mb-6 flex items-center gap-3.5">
          <span
            aria-hidden
            className={cn("size-9 shrink-0 rounded-full border-2 border-edge", field)}
          />
          <div>
            <h2 className="text-3xl leading-tight font-bold tracking-tight">{title}</h2>
            {subtitle && (
              <span className="text-base font-semibold text-muted-foreground">{subtitle}</span>
            )}
          </div>
        </div>
        {children}
      </Card>
    </Field.Provider>
  );
}

export function Block({
  title,
  divided,
  children,
}: {
  title: string;
  divided?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={cn(divided && "mt-6 border-t border-border pt-5")}>
      <h3 className="mb-2.5 text-[0.95em] font-bold text-muted-foreground">{title}</h3>
      {children}
    </div>
  );
}

// tinted box inside a card
export function Callout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-6 rounded-2xl bg-muted p-5">
      <h3 className="mb-2 font-bold">{title}</h3>
      {children}
    </div>
  );
}

export function FeatureList({ items }: { items: string[] }) {
  return (
    <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-foreground">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export function Pills({ items }: { items: string[] }) {
  const field = useContext(Field);
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <span
          key={item}
          className={cn(
            "rounded-full border-[1.5px] border-edge px-3.5 py-1 text-[0.85em] leading-snug font-bold text-foreground",
            field,
          )}
        >
          {item}
        </span>
      ))}
    </div>
  );
}

export function Note({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card variant="panel" className="mb-14 p-5 sm:p-8">
      <h2 className={cn(HEADING, "mb-3 text-2xl md:text-3xl")}>{title}</h2>
      <div className="max-w-prose">{children}</div>
    </Card>
  );
}

const PICKER = "h-auto flex-wrap gap-1.5 rounded-3xl bg-muted p-1.5";
const ITEM =
  "h-auto gap-2 border-0 px-5 py-2.5 data-[state=on]:hover:bg-primary data-[state=on]:hover:text-primary-foreground";
