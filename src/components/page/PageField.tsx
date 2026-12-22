import type { IconifyIcon } from "@iconify/react";
import { Fragment, type ReactNode } from "react";
import { Link } from "react-router-dom";

import { FloatingEmoji } from "@/components/Emoji";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { section, type SectionId } from "@/lib/sections";
import { DISPLAY } from "@/lib/styles";
import { cn } from "cn";

type Crumb = { label: ReactNode; path?: string };

// the coloured band every page opens with: breadcrumbs, title, intro, actions, and big emoji cropped by its edge
export function PageField({
  sectionId,
  title,
  description,
  breadcrumbs = [],
  emojis = [],
  children,
  className,
}: {
  sectionId: SectionId;
  title: ReactNode;
  description?: ReactNode;
  breadcrumbs?: Crumb[];
  // each one needs a position, e.g. "-right-16 -top-10"
  emojis?: { icon: IconifyIcon; className: string; size?: number }[];
  children?: ReactNode;
  className?: string;
}) {
  const { field } = section(sectionId);

  return (
    <section
      className={cn("relative overflow-hidden transition-colors duration-500", field, className)}
    >
      {emojis.map((e, i) => (
        <FloatingEmoji key={i} icon={e.icon} size={e.size} seed={i} className={e.className} />
      ))}

      <div className="relative mx-auto max-w-page px-6 py-7 sm:py-12 md:px-12 md:py-16">
        {breadcrumbs.length > 0 && (
          <Breadcrumb className="mb-4 sm:mb-6">
            <BreadcrumbList className="gap-y-1.5 text-sm leading-relaxed text-foreground sm:gap-y-2 sm:text-base">
              {breadcrumbs.map((b, i) => {
                const isLast = i === breadcrumbs.length - 1;
                return (
                  <Fragment key={i}>
                    <BreadcrumbItem>
                      {isLast || !b.path ? (
                        <BreadcrumbPage className="font-bold">{b.label}</BreadcrumbPage>
                      ) : (
                        <BreadcrumbLink asChild className="underline underline-offset-4">
                          <Link to={b.path}>{b.label}</Link>
                        </BreadcrumbLink>
                      )}
                    </BreadcrumbItem>
                    {!isLast && <BreadcrumbSeparator />}
                  </Fragment>
                );
              })}
            </BreadcrumbList>
          </Breadcrumb>
        )}

        <div className="max-w-2xl">
          <h1 className={DISPLAY}>{title}</h1>
          {/* a div, some descriptions carry block content like star ratings */}
          {description && (
            <div className="mt-3 text-base leading-relaxed sm:mt-5 sm:text-lg md:text-xl">
              {description}
            </div>
          )}
          {children && (
            <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:mt-8 sm:gap-4">
              {children}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
