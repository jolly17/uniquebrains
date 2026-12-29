import { useId, type ReactNode } from "react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { cn } from "cn";

// full-bleed callout band with optional eyebrow, body and pill CTA
export function CalloutBand({
  id,
  eyebrow,
  title,
  children,
  cta,
  className,
}: {
  id?: string;
  eyebrow?: string;
  title: ReactNode;
  children: ReactNode;
  cta?: { label: ReactNode; to: string; onClick?: () => void };
  className?: string;
}) {
  const generatedId = useId();
  const titleId = id ?? generatedId;

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        "[--ring:#ffc65c] calm:[--ring:var(--foreground)] focus-mode:[--ring:var(--foreground)] bg-primary text-primary-foreground transition-colors duration-500 dark:bg-muted dark:text-foreground calm:bg-muted calm:text-foreground",
        className,
      )}
    >
      <div className="mx-auto flex max-w-page flex-col gap-6 px-6 py-10 md:flex-row md:items-center md:justify-between md:gap-12 md:px-12 md:py-14">
        <div className="max-w-2xl">
          {eyebrow && <p className="m-0 text-sm font-bold tracking-wide">{eyebrow}</p>}
          <h2
            id={titleId}
            className={cn(
              "text-3xl leading-tight font-bold text-balance md:text-4xl",
              eyebrow && "mt-1",
            )}
          >
            {title}
          </h2>
          <p className="mt-3 text-lg leading-relaxed">{children}</p>
        </div>
        {cta && (
          <Button
            asChild
            size="pill"
            className="bg-join text-foreground hover:bg-join/90 dark:border-0 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90 calm:border-2 calm:border-edge calm:bg-card calm:text-foreground calm:hover:bg-accent max-md:w-full"
          >
            <Link to={cta.to} onClick={cta.onClick}>
              {cta.label}
            </Link>
          </Button>
        )}
      </div>
    </section>
  );
}
