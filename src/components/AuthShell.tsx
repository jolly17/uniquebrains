import type { ComponentProps, ReactNode } from "react";
import { Link } from "react-router-dom";

import { ModeToggle } from "@/components/mode-toggle";
import { SensoryToggle } from "@/components/sensory-toggle";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { BrandLink } from "@/partials/SiteHeader";
import { TEXT_LINK } from "@/lib/styles";

// legacy form bits, other pages still import these
export const AUTH_FORM = "flex flex-col gap-5";
export const AUTH_GROUP = "relative mb-4 flex flex-col gap-3 last:mb-0";
export const AUTH_INPUT =
  "w-full rounded-lg border border-(--border-color) px-4 py-3 text-[1rem] font-[inherit] transition-[border-color] duration-200 focus:border-[#667eea] focus:shadow-[0_0_0_3px_rgba(99,102,241,0.1)] focus:outline-none";
// text inputs got a heavier border from the old ask-question css
export const AUTH_TEXT_INPUT = "border-2 border-[#e0e0e0] text-[15px]";

const SIGN_IN = { text: "Already have an account?", label: "Sign in", to: "/login" };
const SIGNUP_STEPS = ["Account", "Role", "Profile"];

type Props = {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  // top right "Already have an account? Sign in"
  switchTo?: { text: string; label: string; to: string } | null;
  // index into account, role, profile
  step?: number;
  pitch?: string;
  wide?: boolean;
};

export function AuthShell({
  title,
  subtitle,
  children,
  switchTo = SIGN_IN,
  step,
  pitch = "Connect, learn, and thrive with UniqueBrains today.",
  wide,
}: Props) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-2 px-6 py-3 md:px-12">
        <BrandLink />
        <div className="ml-auto flex flex-wrap items-center gap-4">
          <ModeToggle />
          <SensoryToggle />
          {switchTo && (
            <span className="hidden sm:inline">
              <SwitchLink {...switchTo} />
            </span>
          )}
        </div>
      </header>

      <main className="grid flex-1 lg:grid-cols-2">
        <section className="relative flex items-center overflow-hidden bg-join px-6 py-10 md:px-12 lg:py-0">
          <img
            src="/Uniquebrains-mascot.png"
            alt=""
            aria-hidden
            className="pointer-events-none absolute -right-24 -bottom-24 hidden w-[34rem] max-w-none lg:block calm:w-80 calm:opacity-80 focus-mode:hidden"
          />
          <h1 className="relative max-w-md text-4xl leading-tight font-bold tracking-tight text-balance md:text-5xl">
            {pitch}
          </h1>
        </section>

        <section className="flex items-center justify-center px-6 py-10 md:px-12">
          <div className={cn("w-full max-w-md", wide && "max-w-xl")}>
            {step !== undefined && (
              <ol aria-label="Sign up steps" className="mb-8 flex flex-wrap gap-x-6 gap-y-2">
                {SIGNUP_STEPS.map((label, i) => (
                  <li
                    key={label}
                    aria-current={i === step ? "step" : undefined}
                    className={cn(
                      "flex items-center gap-2 font-bold",
                      i !== step && "text-muted-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-7 items-center justify-center rounded-full border-2 border-edge text-sm",
                        i === step && "bg-primary text-primary-foreground",
                      )}
                    >
                      {i + 1}
                    </span>
                    {label}
                  </li>
                ))}
              </ol>
            )}
            <h2 className="text-3xl font-bold tracking-tight">{title}</h2>
            {subtitle && <p className="mt-2 mb-6 text-lg text-muted-foreground">{subtitle}</p>}
            {!subtitle && <div className="mb-6" />}
            {children}
            {switchTo && (
              <p className="mt-6 sm:hidden">
                <SwitchLink {...switchTo} />
              </p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

function SwitchLink({ text, label, to }: { text: string; label: string; to: string }) {
  return (
    <>
      {text}{" "}
      <Link to={to} className={TEXT_LINK}>
        {label}
      </Link>
    </>
  );
}

export function AuthField({
  id,
  label,
  ...props
}: ComponentProps<typeof Input> & { id: string; label: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="text-base font-bold">
        {label}
      </Label>
      <Input
        id={id}
        name={id}
        className="h-12 rounded-xl border-2 border-edge px-4 text-base"
        {...props}
      />
    </div>
  );
}

export function AuthError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <div
      role="alert"
      className="mb-5 rounded-xl border-2 border-destructive bg-card px-4 py-3 font-medium text-destructive"
    >
      {children}
    </div>
  );
}

export function Divider({ children = "or use your email" }: { children?: ReactNode }) {
  return (
    <div className="my-6 flex items-center gap-4 text-muted-foreground">
      <span className="h-px flex-1 bg-border" />
      {children}
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

// result screens (check your email, link expired, ...)
export function AuthNote({ children }: { children: ReactNode }) {
  return (
    <div className="mb-6 rounded-2xl border-2 border-edge bg-muted p-4 text-lg">{children}</div>
  );
}
