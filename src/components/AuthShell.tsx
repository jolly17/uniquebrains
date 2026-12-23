import type { ComponentProps, ReactNode } from "react";
import { Link } from "react-router-dom";
import type { Control, FieldPath, FieldValues } from "react-hook-form";

import { ModeToggle } from "@/components/mode-toggle";
import { SensoryToggle } from "@/components/sensory-toggle";
import { Alert } from "@/components/ui/alert";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { cn } from "cn";
import { BrandLink } from "@/partials/SiteHeader";
import { TEXT_LINK } from "@/lib/styles";
import { SiteFooter } from "@/partials/SiteFooter";

const AUTH_INPUT = "h-12 rounded-xl border-2 border-edge bg-background px-4 text-base";

const SIGN_IN = { text: "Already have an account?", label: "Sign in", to: "/login" };
const SIGNUP_STEPS = ["Account", "Verify email", "About you"];

type Props = {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  // top right "Already have an account? Sign in"
  switchTo?: { text: string; label: string; to: string } | null;
  // index into account, verify, profile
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
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background">
        <div className="flex items-center gap-3 px-4 py-3 sm:gap-6 sm:px-6 md:px-12">
          <BrandLink />
          <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-4">
            <ModeToggle />
            <div className="hidden sm:block">
              <SensoryToggle />
            </div>
            {switchTo && (
              <span className="hidden whitespace-nowrap lg:inline">
                <SwitchLink {...switchTo} />
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="grid flex-1 lg:grid-cols-2">
        <section className="relative flex items-center overflow-hidden bg-join px-6 py-5 md:px-12 md:py-10 lg:py-0">
          <img
            src="/Uniquebrains-mascot.png"
            alt=""
            aria-hidden
            loading="lazy"
            className="pointer-events-none absolute -right-24 -bottom-24 hidden w-[34rem] max-w-none lg:block calm:w-80 calm:opacity-80 focus-mode:hidden"
          />
          <h1 className="relative max-w-md text-xl leading-tight font-bold tracking-tight text-balance sm:text-3xl md:text-5xl">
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
                        i < step && "bg-content",
                      )}
                    >
                      {i < step ? "✓" : i + 1}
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
              <p className="mt-6 lg:hidden">
                <SwitchLink {...switchTo} />
              </p>
            )}
          </div>
        </section>
      </main>

      <div className="border-t border-border">
        <SiteFooter />
      </div>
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

export function AuthField<T extends FieldValues>({
  control,
  name,
  label,
  ...props
}: Omit<ComponentProps<typeof Input>, "name"> & {
  control: Control<T>;
  name: FieldPath<T>;
  label: ReactNode;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel className="text-base font-bold">{label}</FormLabel>
          <FormControl>
            <Input {...field} className={AUTH_INPUT} {...props} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function AuthError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <Alert variant="destructive" className="mb-5">
      {children}
    </Alert>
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
