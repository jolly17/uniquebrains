import { createContext, useContext, type ReactNode } from "react";

import BackButton from "@/components/BackButton";
import ContentComments from "@/components/ContentComments";
import { tone } from "@/lib/tone";
import { cn } from "@/lib/utils";

// shared bits for the long-form pages under /content.
// the hygiene guide runs everything a notch smaller, hence `compact`
const Compact = createContext(false);

const INK = "text-[#2C3744] dark:text-foreground";
const SUB = "text-[#5C7A99] dark:text-muted-foreground";
const SOFT = "bg-linear-135 from-[#f5f7fa] to-[#e8ecf1] dark:from-muted dark:to-muted";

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
      <div className="min-h-screen bg-linear-135 from-[#667eea] to-[#764ba2]">
        <div className="flex min-h-screen justify-center px-5 py-10 max-tablet:px-4 max-tablet:py-[30px] max-md:px-3 max-md:py-5 max-xs:px-2.5 max-xs:py-4">
          <div className="w-full max-w-[1400px] rounded-3xl bg-white p-12 shadow-[0_20px_60px_rgba(0,0,0,0.3)] max-tablet:rounded-[20px] max-tablet:px-6 max-tablet:py-8 max-md:rounded-2xl max-md:px-[18px] max-md:py-6 max-xs:rounded-[14px] max-xs:px-3.5 max-xs:py-5 dark:bg-card">
            <BackButton to="/content" label="Back to Content" variant="filled" />
            <h1
              className={cn(
                "mb-4 text-center text-[36px] font-bold max-tablet:text-[28px] max-md:mb-3 max-md:text-[24px] max-xs:text-[20px]",
                INK,
              )}
            >
              {title}
            </h1>
            <p
              className={cn(
                "mx-auto mb-10 max-w-[900px] text-center text-[18px] leading-[1.6] max-tablet:mb-8 max-tablet:text-[16px] max-md:mb-7 max-md:text-[15px] max-md:leading-[1.5] max-xs:mb-6 max-xs:text-[14px]",
                compact && "mb-8 max-w-[950px] max-tablet:mb-7 max-md:mb-6 max-xs:mb-5",
                SUB,
              )}
            >
              {intro}
            </p>
            {children}
            <ContentComments contentPage={commentsPage} title={commentsTitle} />
          </div>
        </div>
      </div>
    </Compact.Provider>
  );
}

const BUTTON_SIZES = {
  large: {
    button:
      "gap-3 px-8 py-[18px] text-[16px] max-tablet:px-6 max-tablet:py-3.5 max-tablet:text-[14px] max-md:gap-2 max-md:rounded-xl max-md:px-[18px] max-md:py-3 max-md:text-[13px] max-xs:flex-[1_1_calc(50%-8px)] max-xs:justify-center max-xs:rounded-[10px] max-xs:px-3.5 max-xs:py-2.5 max-xs:text-[12px]",
    icon: "text-[24px] max-md:text-[20px] max-xs:text-[18px]",
  },
  medium: {
    button:
      "gap-2.5 px-6 py-3.5 text-[15px] max-tablet:px-5 max-tablet:py-3 max-tablet:text-[14px] max-md:gap-2 max-md:rounded-xl max-md:px-4 max-md:py-2.5 max-md:text-[13px] max-xs:flex-[1_1_calc(33%-6px)] max-xs:justify-center max-xs:rounded-[10px] max-xs:px-3 max-xs:py-2 max-xs:text-[12px]",
    icon: "text-[22px] max-md:text-[18px] max-xs:text-[20px]",
  },
  small: {
    button:
      "gap-2.5 px-[22px] py-3.5 text-[14px] max-tablet:px-[18px] max-tablet:py-3 max-tablet:text-[13px] max-md:gap-1.5 max-md:rounded-xl max-md:px-3.5 max-md:py-2.5 max-md:text-[12px] max-xs:flex-[1_1_calc(50%-6px)] max-xs:justify-center max-xs:gap-1 max-xs:rounded-[10px] max-xs:px-2.5 max-xs:py-2 max-xs:text-[11px]",
    icon: "text-[20px] max-md:text-[16px] max-xs:text-[18px]",
  },
};

type TopicPickerProps<T extends string> = {
  title?: string;
  color?: string;
  colorTo?: string;
  topics: Topic<T>[];
  value: T;
  onChange: (value: T) => void;
};

// without a title it's the big centered row, with one it's a labelled group
export function TopicPicker<T extends string>({
  title,
  color = "#667eea",
  colorTo = "#764ba2",
  topics,
  value,
  onChange,
}: TopicPickerProps<T>) {
  const compact = useContext(Compact);
  const size = BUTTON_SIZES[!title ? "large" : compact ? "small" : "medium"];

  const buttons = (
    <div
      className={cn(
        "flex flex-wrap justify-center",
        title
          ? "mb-4 gap-3 max-tablet:gap-2.5 max-md:mb-3 max-md:gap-2 max-xs:gap-1.5"
          : "mb-10 gap-4 max-tablet:gap-3 max-md:mb-8 max-md:gap-2.5 max-xs:mb-6 max-xs:gap-2",
        title && compact && "max-xs:mb-2.5",
      )}
    >
      {topics.map((t) => (
        <button
          key={t.value}
          type="button"
          aria-pressed={value === t.value}
          onClick={() => onChange(t.value)}
          className={cn(
            "flex cursor-pointer items-center rounded-2xl border-3 border-transparent font-bold shadow-[0_4px_12px_rgba(0,0,0,0.1)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_8px_20px_rgba(0,0,0,0.15)]",
            SOFT,
            INK,
            size.button,
            value === t.value &&
              "-translate-y-1 border-(--tone) from-(--tone) to-(--tone-to) text-white shadow-[0_8px_24px_color-mix(in_srgb,var(--tone)_40%,transparent)] hover:shadow-[0_8px_24px_color-mix(in_srgb,var(--tone)_40%,transparent)] dark:from-(--tone) dark:to-(--tone-to) dark:text-white",
          )}
        >
          <span className={size.icon}>{t.icon}</span>
          <span className={cn(title && "max-xs:hidden")}>{t.label}</span>
        </button>
      ))}
    </div>
  );

  if (!title) return <div style={tone(color, colorTo)}>{buttons}</div>;

  return (
    <div
      style={tone(color, colorTo)}
      className={cn("mb-8 max-md:mb-6", compact && "mb-7 max-md:mb-[22px] max-xs:mb-[18px]")}
    >
      <div
        className={cn(
          "mb-4 flex items-center gap-2 text-[20px] font-bold before:h-6 before:w-1 before:rounded-[2px] before:bg-linear-180 before:from-(--tone) before:to-(--tone-to) before:content-[''] max-tablet:text-[18px] max-md:mb-3 max-md:text-[16px] max-md:before:h-5 max-md:before:w-[3px] max-xs:text-[15px]",
          compact && "max-xs:mb-2.5",
          INK,
        )}
      >
        {title}
      </div>
      {buttons}
    </div>
  );
}

export function Comparison({ children }: { children: ReactNode }) {
  const compact = useContext(Compact);
  return (
    <div
      className={cn(
        "mb-10 grid grid-cols-2 gap-8 max-tablet:grid-cols-1 max-tablet:gap-6 max-md:mb-7 max-md:gap-5",
        compact && "mb-6 max-md:mb-[22px]",
      )}
    >
      {children}
    </div>
  );
}

type CardProps = {
  color: string;
  colorTo?: string;
  icon: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
};

export function ComparisonCard({ color, colorTo, icon, title, subtitle, children }: CardProps) {
  const compact = useContext(Compact);
  return (
    <div
      style={tone(color, colorTo)}
      className={cn(
        "relative overflow-hidden rounded-[20px] border-l-8 border-(--tone) p-9 shadow-[0_6px_20px_rgba(0,0,0,0.08)] transition-all duration-300 before:absolute before:inset-0 before:bg-linear-135 before:from-transparent before:to-white/60 before:opacity-0 before:transition-opacity before:duration-300 before:content-[''] hover:-translate-y-1.5 hover:shadow-[0_12px_32px_rgba(0,0,0,0.15)] hover:before:opacity-100 max-tablet:p-7 max-md:rounded-2xl max-md:border-l-6 max-md:p-[22px] max-xs:rounded-[14px] max-xs:p-[18px] dark:before:hidden",
        SOFT,
        compact && "p-8",
      )}
    >
      <div className="relative z-1 mb-6 flex items-center gap-3 max-md:mb-5">
        <div
          className={cn(
            "flex size-14 items-center justify-center rounded-xl bg-white text-[32px] shadow-[0_4px_12px_rgba(0,0,0,0.1)] max-md:size-12 max-md:text-[26px] max-xs:size-[42px] max-xs:text-[22px] dark:bg-card",
            compact &&
              "size-[52px] text-[28px] max-md:size-[46px] max-md:text-[24px] max-xs:size-10 max-xs:text-[20px]",
          )}
        >
          {icon}
        </div>
        <div>
          <div
            className={cn(
              "text-[24px] font-bold max-tablet:text-[20px] max-md:text-[18px] max-xs:text-[16px]",
              compact && "text-[22px]",
              INK,
            )}
          >
            {title}
          </div>
          {subtitle && (
            <div
              className={cn(
                "mt-1 text-[14px] font-semibold max-md:text-[12px]",
                compact && "text-[13px]",
                SUB,
              )}
            >
              {subtitle}
            </div>
          )}
        </div>
      </div>
      <div className="relative z-1">{children}</div>
    </div>
  );
}

// heading with a little bar in front, brand gradient or the card's own colour when compact
function Bar({ className, children }: { className?: string; children: ReactNode }) {
  const compact = useContext(Compact);
  return (
    <div
      className={cn(
        "mb-4 flex items-center gap-2 text-[18px] font-bold before:h-5 before:w-1 before:rounded-[2px] before:content-[''] max-md:mb-3 max-md:text-[16px] max-md:before:h-4 max-md:before:w-[3px] max-xs:text-[15px]",
        compact
          ? "mb-3.5 text-[16px] before:h-[18px] before:bg-(--tone) max-md:text-[15px] max-xs:text-[14px]"
          : "before:bg-linear-180 before:from-[#667eea] before:to-[#764ba2]",
        INK,
        className,
      )}
    >
      {children}
    </div>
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
    <div
      className={cn(
        divided &&
          "mt-6 border-t-2 border-black/5 pt-6 max-md:mt-5 max-md:pt-5 dark:border-white/10",
      )}
    >
      <Bar>{title}</Bar>
      {children}
    </div>
  );
}

// tinted box inside a card, pass the tint as gradient stops
export function Callout({
  title,
  tint,
  children,
}: {
  title: string;
  tint: string;
  children: ReactNode;
}) {
  const compact = useContext(Compact);
  return (
    <div
      className={cn(
        "mt-6 rounded-xl border-l-4 border-(--tone) bg-linear-135 p-5 max-tablet:p-4 max-md:mt-5 max-md:rounded-[10px] max-md:p-3.5 max-xs:p-3 dark:bg-(--tone)/10 dark:bg-none",
        compact && "mt-5 p-[18px] max-tablet:p-[18px] max-md:mt-[18px]",
        tint,
      )}
    >
      {compact ? (
        <Bar className="mb-2.5 text-[15px] max-md:mb-2 max-md:text-[14px]">{title}</Bar>
      ) : (
        <div className={cn("mb-3 text-[16px] font-bold max-md:mb-2.5 max-md:text-[14px]", INK)}>
          {title}
        </div>
      )}
      {children}
    </div>
  );
}

export function FeatureList({ items, boxed }: { items: string[]; boxed?: boolean }) {
  const compact = useContext(Compact);
  return (
    <ul className={cn("m-0 list-none p-0", compact && !boxed && "mb-5")}>
      {items.map((item) => (
        <li
          key={item}
          className={cn(
            "relative before:absolute before:text-(--tone) before:content-['●']",
            compact
              ? "mb-2.5 pl-6 text-[14px] leading-[1.7] before:left-1.5 before:text-[16px] max-md:mb-2 max-md:pl-[22px] max-md:text-[13px] max-md:leading-[1.6] max-md:before:text-[14px] max-xs:pl-[18px] max-xs:text-[12px]"
              : "mb-3 pl-7 text-[15px] leading-[1.8] before:left-2 before:text-[20px] max-md:mb-2.5 max-md:pl-6 max-md:text-[14px] max-md:leading-[1.6] max-md:before:text-[16px] max-xs:pl-5 max-xs:text-[13px]",
            boxed
              ? cn(
                  "mb-2 text-[13px] leading-[1.7] max-md:mb-1.5 max-md:text-[12px] max-md:leading-[1.6]",
                  INK,
                )
              : SUB,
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
    <div>
      {items.map((item) => (
        <span
          key={item}
          className="m-1 inline-block rounded-[20px] bg-linear-135 from-(--tone) to-(--tone-to) px-3.5 py-1.5 text-[13px] font-semibold text-white shadow-[0_2px_8px_color-mix(in_srgb,var(--tone)_30%,transparent)] max-md:m-[3px] max-md:px-3 max-md:py-[5px] max-md:text-[12px]"
        >
          {item}
        </span>
      ))}
    </div>
  );
}

export function Note({ title, children }: { title: string; children: ReactNode }) {
  const compact = useContext(Compact);
  return (
    <div
      className={cn(
        "rounded-2xl border-l-6 border-[#F39C12] bg-linear-135 from-[#FFF4E6] to-[#FFE8CC] p-7 text-[15px] leading-[1.8] shadow-[0_4px_16px_rgba(243,156,18,0.1)] max-tablet:p-6 max-md:rounded-xl max-md:p-5 max-md:text-[14px] max-md:leading-[1.7] max-xs:p-4 max-xs:text-[13px] dark:bg-[#E67E22]/10 dark:bg-none",
        compact &&
          "mt-7 p-6 text-[14px] leading-[1.8] max-tablet:p-[22px] max-md:mt-[22px] max-md:p-[18px] max-md:text-[13px] max-md:leading-[1.7] max-xs:mt-[18px] max-xs:p-3.5 max-xs:text-[12px]",
        INK,
      )}
    >
      <strong
        className={cn(
          "text-[16px] text-[#E67E22] max-md:text-[15px]",
          compact && "text-[15px] max-md:text-[14px] max-xs:text-[13px]",
        )}
      >
        {compact ? (
          `💡 ${title}`
        ) : (
          <>
            <span className="mr-2 align-middle text-[18px]">💡</span>
            {title}
          </>
        )}
      </strong>
      {compact ? <br /> : " "}
      {children}
    </div>
  );
}
