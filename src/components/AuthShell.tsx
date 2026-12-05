import type { ComponentProps, ReactNode } from "react";
import { CircleAlert, CircleCheck, Loader2 } from "lucide-react";
import {
  BookOpenText,
  Calculator,
  Cookie,
  Cpu,
  DotsThree,
  Flask,
  Globe,
  MusicNotes,
  PaintBrush,
  PawPrint,
  PencilLine,
  Prohibit,
  PuzzlePiece,
  Scroll,
  SoccerBall,
  Lightning,
  GameController,
  Sparkle,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react";
import type { Control, FieldPath, FieldValues } from "react-hook-form";

import Logo from "@/components/Logo";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { BTN_LIP, FIELD, NOTE, PRESS, SHEET } from "@/lib/styles";
import { cn } from "@/lib/utils";

// other pages still compose these
export const AUTH_FORM = "flex flex-col gap-5";
export const AUTH_GROUP = "relative mb-4 flex flex-col gap-3 last:mb-0";
export const AUTH_INPUT = FIELD;
export const AUTH_TEXT_INPUT = "";
export const AUTH_TITLE = "mb-2 text-[1.875rem] max-md:text-[1.5rem]!";
export const AUTH_SUBMIT = `${BTN_LIP.default} w-full`;
export const AUTH_SECONDARY = `${BTN_LIP.outline} w-full`;
export const AUTH_SUBTITLE = "mb-8 text-(--muted-ink)";
export const AUTH_LINK = "font-bold text-(--brand-ink)";

const CONTROL =
  "h-12 rounded-[0.875rem] border-[1.5px] border-(--line) bg-(--surface) px-4 text-base";
const LABEL = "text-base font-bold text-(--ink)";

export function AuthShell({ logo, children }: { logo?: boolean; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-(--page) p-5 sm:p-6">
      {logo && <Logo size="medium" />}
      <div className={cn(SHEET, "w-full max-w-md p-6")}>{children}</div>
    </div>
  );
}

export function AuthFooter({ children }: { children: ReactNode }) {
  return <p className="mt-6 text-(--muted-ink)">{children}</p>;
}

export function Divider() {
  return (
    <div className="my-6 flex items-center gap-4 text-sm text-(--muted-ink)">
      <Separator className="flex-1" />
      <span>or</span>
      <Separator className="flex-1" />
    </div>
  );
}

export function AuthError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <Alert variant="destructive" className={cn(NOTE, "mb-6 border-0 bg-(--color-danger-light)")}>
      <CircleAlert />
      <AlertDescription className="text-base text-(--ink)">{children}</AlertDescription>
    </Alert>
  );
}

const TONES = {
  success: { Icon: CircleCheck, cls: "bg-(--color-success-light) text-(--color-success)" },
  error: { Icon: CircleAlert, cls: "bg-(--color-danger-light) text-(--danger)" },
  wait: { Icon: Loader2, cls: "bg-(--surface-2) text-(--muted-ink) [&_svg]:animate-spin" },
};

export function AuthStatus({
  tone,
  title,
  message,
  children,
}: {
  tone: keyof typeof TONES;
  title: string;
  message: ReactNode;
  children?: ReactNode;
}) {
  const { Icon, cls } = TONES[tone];
  return (
    <div>
      <div className={cn("mb-4 flex size-12 items-center justify-center rounded-full", cls)}>
        <Icon className="size-6" />
      </div>
      <h2 className="mb-3 text-[1.875rem] max-md:text-[1.5rem]!">{title}</h2>
      <p className="mb-6 text-[1.0625rem] leading-[1.6] text-(--ink) [&_strong]:text-(--brand-ink)">
        {message}
      </p>
      {children}
    </div>
  );
}

export const STATUS_INSTRUCTIONS = "mb-6 text-base leading-[1.6] text-(--muted-ink)";

type FieldProps<T extends FieldValues> = {
  control: Control<T>;
  name: FieldPath<T>;
  label: ReactNode;
  hint?: ReactNode;
};

export function TextField<T extends FieldValues>({
  control,
  name,
  label,
  hint,
  className,
  ...input
}: FieldProps<T> & Omit<ComponentProps<"input">, "name" | "value" | "defaultValue">) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel className={LABEL}>{label}</FormLabel>
          <FormControl>
            <Input
              {...input}
              {...field}
              value={field.value ?? ""}
              className={cn(CONTROL, className)}
            />
          </FormControl>
          {hint && <FormDescription className="text-base">{hint}</FormDescription>}
          <FormMessage className="text-base" />
        </FormItem>
      )}
    />
  );
}

export function TextAreaField<T extends FieldValues>({
  control,
  name,
  label,
  hint,
  ...area
}: FieldProps<T> & Omit<ComponentProps<"textarea">, "name" | "value" | "defaultValue">) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          {label && <FormLabel className={LABEL}>{label}</FormLabel>}
          {hint && <FormDescription className="text-base">{hint}</FormDescription>}
          <FormControl>
            <Textarea
              {...area}
              {...field}
              value={field.value ?? ""}
              className="min-h-32 rounded-xl border-[1.5px] border-(--line) bg-(--surface) px-4 py-3 text-base"
            />
          </FormControl>
          <FormMessage className="text-base" />
        </FormItem>
      )}
    />
  );
}

const PICTOGRAMS: Record<string, PhosphorIcon> = {
  none: Prohibit,
  autism: PuzzlePiece,
  adhd: Lightning,
  dyslexia: BookOpenText,
  dysgraphia: PencilLine,
  dyscalculia: Calculator,
  art: PaintBrush,
  music: MusicNotes,
  science: Flask,
  math: Calculator,
  reading: BookOpenText,
  coding: Cpu,
  sports: SoccerBall,
  nature: PawPrint,
  history: Scroll,
  languages: Globe,
  gaming: GameController,
  cooking: Cookie,
  other: DotsThree,
};

// picture cards: pictogram on top, word below, selected = pushed in
export function CheckTilesField<T extends FieldValues>({
  control,
  name,
  label,
  hint,
  options,
  className,
}: FieldProps<T> & { options: { value: string; label: string }[]; className?: string }) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => {
        const selected: string[] = field.value ?? [];
        const toggle = (v: string) =>
          field.onChange(selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v]);
        return (
          <FormItem>
            {label && <FormLabel className={LABEL}>{label}</FormLabel>}
            {hint && <FormDescription className="text-base">{hint}</FormDescription>}
            <div
              className={cn(
                "grid grid-cols-2 gap-3 pb-1 sm:grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))]",
                className,
              )}
            >
              {options.map((o) => {
                const Pictogram = PICTOGRAMS[o.value] ?? Sparkle;
                return (
                  <button
                    key={o.value}
                    type="button"
                    aria-pressed={selected.includes(o.value)}
                    onClick={() => toggle(o.value)}
                    className={cn(
                      PRESS,
                      "flex h-full min-h-28 flex-col items-center justify-center gap-2 p-4 text-center text-base font-bold",
                    )}
                  >
                    <Pictogram weight="duotone" size={32} className="text-(--sec)" />
                    {o.label}
                  </button>
                );
              })}
            </div>
            <FormMessage className="text-base" />
          </FormItem>
        );
      }}
    />
  );
}
