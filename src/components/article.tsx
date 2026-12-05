import { createContext, useContext, type ComponentType, type ReactNode } from "react";
import {
  ChatCircle,
  Ear,
  Eye,
  Drop,
  Flower,
  Heartbeat,
  HandPalm,
  Lock,
  PersonSimpleWalk,
  Scissors,
  ShieldCheck,
  SprayBottle,
  Sparkle,
  Spiral,
  Target,
  Toilet,
  TShirt,
  UsersThree,
  Wind,
  type IconProps,
} from "@phosphor-icons/react";

import BackButton from "@/components/BackButton";
import ContentComments from "@/components/ContentComments";
import { Card } from "@/components/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { CHIP, NOTE, SHEET } from "@/lib/styles";
import { cn } from "@/lib/utils";

// data files store these names
const PICTOGRAMS: Record<string, ComponentType<IconProps>> = {
  ChatCircle,
  Drop,
  Ear,
  Eye,
  Flower,
  HandPalm,
  Heartbeat,
  Lock,
  PersonSimpleWalk,
  Scissors,
  ShieldCheck,
  Sparkle,
  Spiral,
  SprayBottle,
  Target,
  Toilet,
  TShirt,
  UsersThree,
  Wind,
};

export function Pictogram({ name, size = 24 }: { name: string; size?: number }) {
  const Icon = PICTOGRAMS[name] ?? Sparkle;
  return <Icon weight="duotone" size={size} aria-hidden />;
}

// shared bits for the long-form pages under /content.
// the hygiene guide runs everything a notch smaller, hence `compact`
const Compact = createContext(false);

const INK = "text-(--ink)";
const SUB = "text-(--muted-ink)";

export type Topic<T extends string = string> = { value: T; label: string; icon: string };

type ArticlePageProps = {
  title: string;
  intro: string;
  commentsPage: string;
  commentsTitle: string;
  compact?: boolean;
  children: ReactNode;
};

export function ArticlePage({
  title,
  intro,
  commentsPage,
  commentsTitle,
  compact = false,
  children,
}: ArticlePageProps) {
  return (
    <Compact.Provider value={compact}>
      <div>
        <BackButton to="/content" label="Back to Content" variant="light" />
        <h1 className="mb-4 max-w-[70ch] text-[2.25rem] max-md:text-[1.75rem]!">{title}</h1>
        <p className={cn("mb-10 max-w-[70ch] text-lg leading-[1.7]", compact && "mb-8", SUB)}>
          {intro}
        </p>
        {children}
        <ContentComments contentPage={commentsPage} title={commentsTitle} />
      </div>
    </Compact.Provider>
  );
}

type TopicPickerProps<T extends string> = {
  title?: string;
  topics: Topic<T>[];
  value: T;
  onChange: (value: T) => void;
};

// without a title it's the big row, with one it's a labelled group
export function TopicPicker<T extends string>({
  title,
  topics,
  value,
  onChange,
}: TopicPickerProps<T>) {
  const compact = useContext(Compact);

  const group = (
    <ToggleGroup
      type="single"
      spacing={2}
      value={value}
      onValueChange={(v) => v && onChange(v as T)}
      className={cn("h-auto w-full flex-wrap justify-start gap-2 pb-1", !title && "mb-10")}
    >
      {topics.map((t) => (
        <ToggleGroupItem
          key={t.value}
          value={t.value}
          className={cn(
            CHIP,
            "gap-2.5 rounded-[0.875rem] text-base text-(--ink) hover:bg-(--surface) hover:text-(--ink) data-[state=on]:text-(--ink)",
          )}
        >
          <span className="text-(--sec)">
            <Pictogram name={t.icon} />
          </span>
          {t.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );

  if (!title) return group;

  return (
    <div className={cn("mb-8", compact && "mb-7")}>
      <h2 className="mb-3 text-[1.25rem]">{title}</h2>
      {group}
    </div>
  );
}

export function Comparison({ children }: { children: ReactNode }) {
  const compact = useContext(Compact);
  return (
    <div className={cn("mb-10 grid grid-cols-2 gap-6 max-tablet:grid-cols-1", compact && "mb-6")}>
      {children}
    </div>
  );
}

type CardProps = {
  icon?: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
};

export function ComparisonCard({ icon, title, subtitle, children }: CardProps) {
  return (
    <Card className={cn(SHEET, "h-full gap-0 p-6 shadow-none max-md:p-5")}>
      <div className="mb-6 flex items-center gap-3">
        {icon && (
          <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-(--sec-tint) text-(--sec)">
            <Pictogram name={icon} />
          </div>
        )}
        <div>
          <h3 className="text-[1.375rem] max-md:text-[1.125rem]">{title}</h3>
          {subtitle && <div className={cn("mt-1 text-base font-semibold", SUB)}>{subtitle}</div>}
        </div>
      </div>
      <div>{children}</div>
    </Card>
  );
}

function Sub({ className, children }: { className?: string; children: ReactNode }) {
  return <h4 className={cn("mb-3 text-[1.125rem] font-bold", className)}>{children}</h4>;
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
    <div className={cn(divided && "mt-6 border-t-[1.5px] border-(--line) pt-6")}>
      <Sub>{title}</Sub>
      {children}
    </div>
  );
}

// tinted box inside a card
export function Callout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={cn(NOTE, "mt-6 p-5 max-md:p-4")}>
      <Sub className="mb-2.5 text-base">{title}</Sub>
      {children}
    </div>
  );
}

export function FeatureList({ items, boxed }: { items: string[]; boxed?: boolean }) {
  return (
    <ul className="m-0 list-none p-0">
      {items.map((item) => (
        <li
          key={item}
          className={cn(
            "relative mb-2.5 pl-6 text-base leading-[1.7] before:absolute before:left-1 before:text-(--sec) before:content-['●']",
            boxed ? INK : SUB,
          )}
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

export function Pills({ items }: { items: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <span
          key={item}
          className="rounded-full border border-(--line) bg-(--sec-tint) px-3.5 py-1.5 text-base font-semibold text-(--ink)"
        >
          {item}
        </span>
      ))}
    </div>
  );
}

export function Note({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={cn(SHEET, "max-w-[70ch] p-6 text-base leading-[1.8]", INK)}>
      <strong className="text-(--ink)">{title}</strong> {children}
    </div>
  );
}

// definition under a picker
export function Definition({ children }: { children: ReactNode }) {
  return <div className={cn(NOTE, "mb-8 max-w-[70ch] text-base leading-[1.6]")}>{children}</div>;
}
