import { Search } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { useQuestions, useTopics } from "@/apis/community";
import { DiscussionList } from "@/components/community/DiscussionList";
import { useListParams } from "@/components/community/useListParams";
import { TopicCommand, type TopicItem } from "@/components/community/TopicCommand";
import { PageField } from "@/components/page/PageField";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Card } from "@/components/ui/card";
import { TAP, TEXT_LINK } from "@/lib/styles";
import { cn } from "cn";

const SCOPES = [
  { value: "popular", label: "Popular" },
  { value: "az", label: "A to Z" },
];

export default function Community() {
  const { sort, page, search, setSearch } = useListParams();
  const [scope, setScope] = useState("popular");
  const deferred = useDeferredValue(search);
  const questions = useQuestions({ search: deferred, sort, page });
  const { data: topics = [] } = useTopics();

  const ordered = useMemo<TopicItem[]>(
    () => (scope === "az" ? [...topics].sort((a, b) => a.name.localeCompare(b.name)) : topics),
    [topics, scope],
  );

  return (
    <>
      <SEO
        title="Community"
        description="Ask questions, share experiences, and find support from people who understand."
      />
      <PageField
        sectionId="community"
        title="Community"
        description="Ask questions, share experiences, and find support."
        breadcrumbs={[{ label: "Home", path: "/" }, { label: "Community" }]}
      >
        <form
          role="search"
          onSubmit={(e) => e.preventDefault()}
          className="flex w-full flex-col gap-3 lg:flex-row lg:items-center lg:gap-4"
        >
          <div className="relative w-full lg:min-w-64 lg:flex-1">
            <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search all discussions"
              placeholder="Search all discussions"
              className="h-11 rounded-full border-2 border-edge bg-card pl-12 text-base sm:h-12 md:text-base"
            />
          </div>
          <div className="flex w-full items-center gap-2.5 lg:w-auto">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="pill"
                  className="h-10 flex-1 px-4 text-sm sm:h-11 sm:flex-none sm:text-base lg:hidden"
                >
                  Browse topics
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-80 p-1">
                <p className="px-3 pt-2 text-base font-bold">Topics</p>
                <TopicCommand topics={ordered} to={(t) => `/community/${t.slug}`} />
              </PopoverContent>
            </Popover>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  size="pill"
                  className="h-10 flex-1 px-4 text-sm sm:h-11 sm:flex-none sm:text-base"
                >
                  Start a discussion
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 p-1">
                <p className="px-3 pt-2 text-base font-bold">Pick a topic</p>
                <TopicCommand topics={ordered} to={(t) => `/community/${t.slug}/ask`} />
              </PopoverContent>
            </Popover>
          </div>
        </form>
      </PageField>

      <div className="mx-auto grid max-w-page gap-8 px-6 py-6 sm:py-10 md:px-12 lg:grid-cols-[1fr_20rem] lg:gap-12 lg:py-12">
        <main className="min-w-0">
          <DiscussionList
            showTopic
            heading={search ? `Results for "${search}"` : "Latest discussions"}
            headingAction={
              search && (
                <Button variant="text" className="text-base" onClick={() => setSearch("")}>
                  Clear search
                </Button>
              )
            }
            rows={questions.data?.rows ?? []}
            total={questions.data?.total ?? 0}
            loading={questions.isLoading}
            empty={
              <>
                <strong className="block text-lg">No discussions found</strong>
                <span className="text-base text-muted-foreground">
                  Try a different word, or start a discussion.
                </span>
              </>
            }
          />
        </main>

        <aside className="space-y-6" id="topics">
          <Card variant="panel" asChild className="p-5 max-lg:hidden">
            <section>
              <h2 className="text-xl font-bold">Topics</h2>
              <ToggleGroup
                type="single"
                value={scope}
                onValueChange={(v) => v && setScope(v)}
                spacing={2}
                aria-label="Topic order"
                className="mt-3"
              >
                {SCOPES.map((s) => (
                  <ToggleGroupItem
                    key={s.value}
                    value={s.value}
                    variant="chip"
                    className="text-base"
                  >
                    {s.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <TopicCommand topics={ordered} to={(t) => `/community/${t.slug}`} className="mt-3" />
            </section>
          </Card>

          <Card variant="panel" asChild className="p-5">
            <section>
              <strong className="block text-lg">Can't find the right topic?</strong>
              <p className="mt-1 text-base text-muted-foreground">
                Create a new community topic and start the conversation!
              </p>
              <Link
                to="/community/create-topic"
                className={cn(TEXT_LINK, TAP, "mt-3 inline-block text-base")}
              >
                Create new topic
              </Link>
            </section>
          </Card>
        </aside>
      </div>
    </>
  );
}
