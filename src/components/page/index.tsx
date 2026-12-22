import type { PropsWithChildren, ReactNode } from "react";

import { cn } from "cn";

export { CalloutBand } from "./CalloutBand";
export { ChoiceCardGrid, type ChoiceCard } from "./ChoiceCardGrid";
export { PageField } from "./PageField";

// plain header for working pages (dashboards, forms, profile, admin). public pages open with PageField instead
const PageHeader = ({ className, children }: PropsWithChildren<{ className?: string }>) => (
  <div
    className={cn(
      "mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
      className,
    )}
  >
    {children}
  </div>
);

const PageTitle = ({ children, className }: PropsWithChildren<{ className?: string }>) => (
  <h1
    className={cn("min-w-0 text-3xl font-bold tracking-tight break-words md:text-4xl", className)}
  >
    {children}
  </h1>
);

const PageDescription = ({ children, className }: PropsWithChildren<{ className?: string }>) => (
  <p className={cn("mt-2 max-w-2xl text-base text-muted-foreground md:text-lg", className)}>
    {children}
  </p>
);

// centred column with page padding, for pages under <Layout wide />
const PageContainer = ({
  children,
  className,
  narrow = false,
}: {
  children: ReactNode;
  className?: string;
  narrow?: boolean;
}) => (
  <div
    className={cn(
      "mx-auto w-full px-4 py-8 sm:px-6 md:px-12 md:py-12",
      narrow ? "max-w-3xl" : "max-w-page",
      className,
    )}
  >
    {children}
  </div>
);

export { PageContainer, PageDescription, PageHeader, PageTitle };
