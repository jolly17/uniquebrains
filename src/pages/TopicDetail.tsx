import { Link, useParams } from "react-router-dom";

import { useQuestions, useTopic, useTopics } from "@/apis/community";
import { DiscussionList } from "@/components/community/DiscussionList";
import { useListParams } from "@/components/community/useListParams";
import { QuestionComposer } from "@/components/community/QuestionComposer";
import FollowButton from "@/components/FollowButton";
import { PageField } from "@/components/page/PageField";
import SEO from "@/components/SEO";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { TEXT_LINK } from "@/lib/styles";
import { Button } from "@/components/ui/button";
import { cn } from "cn";

const GUIDELINES = [
  "Be kind and assume good intentions.",
  "Share what worked for you, not what others must do.",
  "Keep other people's private details private.",
];

export default function TopicDetail() {
  const { slug = "" } = useParams();
  const { sort, page } = useListParams();
  const topic = useTopic(slug);
  const { data: topics = [] } = useTopics();
  const questions = useQuestions({ topicId: topic.data?.id, sort, page }, !!topic.data);

  if (topic.isError) {
    return (
      <div className="mx-auto max-w-page px-6 py-24 text-center md:px-12">
        <h1 className="text-3xl font-bold">Topic not found</h1>
        <Button asChild size="pill" className="mt-6">
          <Link to="/community">Back to Community</Link>
        </Button>
      </div>
    );
  }
  if (!topic.data) {
    return (
      <div className="mx-auto max-w-page space-y-4 px-6 py-16 md:px-12">
        <p role="status" className="sr-only">
          Loading...
        </p>
        <Skeleton className="h-16 w-1/2" />
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const { name, description } = topic.data;
  const others = topics.filter((t) => t.slug !== slug);

  return (
    <>
      <SEO title={name} description={description} />
      <PageField
        sectionId="community"
        title={name}
        description={description}
        breadcrumbs={[{ label: "Community", path: "/community" }, { label: name }]}
      >
        <strong className="text-lg">{questions.data?.total ?? 0} discussions</strong>
        <FollowButton kind="topic" target={topic.data.id} label="Follow topic" />
        <Button asChild size="pill">
          <Link to={`/community/${slug}/ask`}>Start a discussion</Link>
        </Button>
      </PageField>

      <div className="mx-auto grid max-w-page gap-12 px-6 py-12 md:px-12 lg:grid-cols-[1fr_20rem]">
        <main className="min-w-0 space-y-10">
          {others.length > 0 && (
            <nav aria-label="Other topics" className="-mx-6 overflow-x-auto px-6 lg:hidden">
              <ul className="m-0 flex list-none gap-2 p-0">
                {others.map((t) => (
                  <li key={t.id} className="shrink-0">
                    <Link
                      to={`/community/${t.slug}`}
                      className="inline-flex min-h-11 items-center rounded-full border-2 border-edge bg-card px-4 text-base font-bold no-underline"
                    >
                      {t.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <QuestionComposer topic={topic.data} />
          <DiscussionList
            heading="Discussions"
            rows={questions.data?.rows ?? []}
            total={questions.data?.total ?? 0}
            loading={questions.isLoading}
            empty={
              <>
                <strong className="block text-lg">No questions yet</strong>
                <span className="text-base text-muted-foreground">
                  Be the first to ask a question in this topic!
                </span>
              </>
            }
          />
        </main>

        <aside className="space-y-6">
          <Side title="About this topic">
            <p className="text-base">{description}</p>
          </Side>
          {others.length > 0 && (
            <Side title="Other topics" className="max-lg:hidden">
              <ul className="space-y-2 text-base">
                {others.map((t) => (
                  <li key={t.id}>
                    <Link to={`/community/${t.slug}`} className={TEXT_LINK}>
                      {t.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </Side>
          )}
          <Side title="Community guidelines">
            <ul className="list-disc space-y-2 pl-5 text-base">
              {GUIDELINES.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </Side>
        </aside>
      </div>
    </>
  );
}

function Side({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card variant="panel" asChild className={cn("p-5", className)}>
      <section>
        <h2 className="mb-3 text-xl font-bold">{title}</h2>
        {children}
      </section>
    </Card>
  );
}
