import type { ReactNode } from "react";

import { PageContainer } from "@/components/page";
import { PageField } from "@/components/page/PageField";
import SEO from "@/components/SEO";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Props = {
  title: string;
  updated: string;
  children: ReactNode;
};

export default function LegalPage({ title, updated, children }: Props) {
  return (
    <>
      <SEO title={`${title} | UniqueBrains`} description={`${title} for UniqueBrains. Last updated ${updated}.`} />
      <PageField
        sectionId="content"
        title={title}
        description={`Last updated ${updated}`}
        breadcrumbs={[{ label: "Home", path: "/" }, { label: title }]}
      />
      <PageContainer narrow>
        <Card variant="panel" className={cn("p-5 sm:p-8", PROSE)}>
          {children}
        </Card>
      </PageContainer>
    </>
  );
}

const PROSE =
  "break-words [&_a]:font-bold [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-8 [&_h2]:mb-4 [&_h2]:text-2xl [&_h2]:font-bold [&_h3]:mt-6 [&_h3]:mb-3 [&_h3]:text-xl [&_h3]:font-bold [&_li]:mb-2 [&_li]:leading-relaxed [&_li]:text-muted-foreground [&_p]:mb-4 [&_p]:leading-relaxed [&_p]:text-muted-foreground [&_section]:mb-10 [&_ul]:mb-4 [&_ul]:ml-6 [&_ul]:list-disc [&_section:first-child_h2]:mt-0";
