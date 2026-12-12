import { Link } from "react-router-dom";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { PILL } from "@/lib/styles";

export function QuestionHeader({
  slug,
  topic,
  title,
}: {
  slug: string;
  topic?: string;
  title?: string;
}) {
  return (
    <section className="bg-community">
      <div className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-4 px-6 py-6 md:px-12">
        <Breadcrumb className="min-w-0">
          <BreadcrumbList className="text-base text-foreground">
            <BreadcrumbItem>
              <BreadcrumbLink asChild className="underline underline-offset-4">
                <Link to="/community">Community</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild className="underline underline-offset-4">
                <Link to={`/community/${slug}`}>{topic ?? "Topic"}</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem className="min-w-0">
              <BreadcrumbPage className="truncate font-bold">{title ?? "Question"}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <Button asChild className={PILL}>
          <Link to={`/community/${slug}/ask`}>Start a discussion</Link>
        </Button>
      </div>
    </section>
  );
}
