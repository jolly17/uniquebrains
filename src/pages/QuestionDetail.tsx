import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import {
  useAnswers,
  useCountView,
  useCreateAnswer,
  useDeleteQuestion,
  useQuestion,
  useQuestions,
  useUpdateQuestion,
  useVote,
} from "@/apis/community";
import { ConfirmDelete } from "@/components/community/ConfirmDelete";
import { authorName, timeAgo } from "@/components/community/format";
import { ReplyForm } from "@/components/community/ReplyForm";
import { buildTree, reportLink, type Answer, type ReplySort } from "@/components/community/replies";
import { ReplyTree } from "@/components/community/ReplyTree";
import { ShareMenu } from "@/components/community/ShareMenu";
import SEO from "@/components/SEO";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useAuth } from "@/context/AuthContext";
import { CARD, CHIP_PILL, PILL, TEXT_LINK } from "@/lib/styles";
import { cn } from "@/lib/utils";

const SORTS: { value: ReplySort; label: string }[] = [
  { value: "top", label: "Top" },
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
];

export default function QuestionDetail() {
  const { slug = "", id = "" } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params, setParams] = useSearchParams();
  const question = useQuestion(id);
  const answers = useAnswers(id);
  const related = useQuestions(
    { topicId: question.data?.topic_id, sort: "popular", page: 1 },
    !!question.data?.topic_id,
  );
  useCountView(id);
  const vote = useVote();
  const create = useCreateAnswer();
  const update = useUpdateQuestion();
  const remove = useDeleteQuestion();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");

  const sort = (SORTS.find((s) => s.value === params.get("sort"))?.value ?? "top") as ReplySort;
  const list = useMemo<Answer[]>(() => answers.data ?? [], [answers.data]);
  const tree = useMemo(() => buildTree(list, sort), [list, sort]);
  // parent_id only comes back once the migration has run
  const canNest = list.length === 0 || list.some((a) => "parent_id" in a);

  const requireLogin = () => {
    sessionStorage.setItem("redirectAfterLogin", pathname);
    navigate("/login", { state: { from: pathname } });
  };

  if (question.isError) {
    return (
      <div className="mx-auto max-w-page px-6 py-24 text-center md:px-12">
        <h1 className="text-3xl font-bold">Question not found</h1>
        <Button asChild className={cn(PILL, "mt-6")}>
          <Link to="/community">Back to Community</Link>
        </Button>
      </div>
    );
  }

  const q = question.data;
  const more = (related.data?.rows ?? []).filter((r) => r.id !== id).slice(0, 5);
  const bestId = list.find((a) => a.is_best_answer)?.id;
  const latestId = [...list].sort((a, b) => b.created_at.localeCompare(a.created_at))[0]?.id;
  const url = window.location.href.split("#")[0];
  const isAsker = !!user && user.id === q?.author_id;

  const saveTitle = () => {
    if (!title.trim()) return toast.error("Question title cannot be empty");
    update.mutate(
      { id, title: title.trim() },
      {
        onSuccess: () => setEditing(false),
        onError: () => toast.error("Failed to update question"),
      },
    );
  };

  const postAnswer = (content: string, anonymous: boolean, reset: () => void) => {
    if (!user) return requireLogin();
    create.mutate(
      { question_id: id, author_id: user.id, content, is_anonymous: anonymous },
      { onSuccess: reset, onError: () => toast.error("Failed to post answer") },
    );
  };

  return (
    <>
      {q && <SEO title={q.title} />}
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
                  <Link to={`/community/${slug}`}>{q?.topics?.name ?? "Topic"}</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem className="min-w-0">
                <BreadcrumbPage className="truncate font-bold">
                  {q?.title ?? "Question"}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <Button asChild className={PILL}>
            <Link to={`/community/${slug}/ask`}>Start a discussion</Link>
          </Button>
        </div>
      </section>

      <div className="mx-auto grid max-w-page gap-12 px-6 py-10 md:px-12 lg:grid-cols-[minmax(0,45rem)_20rem]">
        <main className="min-w-0">
          {!q ? (
            <div className="space-y-4">
              <p role="status" className="sr-only">
                Loading...
              </p>
              <Skeleton className="h-10 w-4/5" />
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-32 w-full" />
            </div>
          ) : (
            <article>
              <Link to={`/community/${slug}`} className={cn(TEXT_LINK, "text-base")}>
                {q.topics?.name}
              </Link>
              {editing ? (
                <div className="mt-3 space-y-3">
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={300}
                    aria-label="Question title"
                    className="h-12 text-xl md:text-xl"
                  />
                  <div className="flex gap-4">
                    <Button
                      variant="link"
                      className={cn(TEXT_LINK, "p-0 text-base")}
                      onClick={saveTitle}
                    >
                      Save
                    </Button>
                    <Button
                      variant="link"
                      className={cn(TEXT_LINK, "p-0 text-base")}
                      onClick={() => setEditing(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <h1 className="mt-2 text-2xl leading-tight font-bold text-balance break-words sm:text-3xl md:text-4xl">
                  {q.title}
                </h1>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-x-4 text-base text-muted-foreground">
                <strong className="text-foreground">
                  Asked by {authorName(q.is_anonymous, q.profiles)}
                </strong>
                <span>{timeAgo(q.created_at)}</span>
                <span>{q.view_count} views</span>
              </div>

              {q.image_url && (
                <img
                  src={q.image_url}
                  alt="Question media"
                  className="mt-5 max-w-full rounded-2xl border-2 border-edge"
                />
              )}

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-base">
                <Button
                  variant="link"
                  className={cn(TEXT_LINK, "h-auto p-0 text-base")}
                  onClick={() =>
                    user
                      ? vote.mutate(
                          { kind: "question", id },
                          { onError: () => toast.error("Failed to vote") },
                        )
                      : requireLogin()
                  }
                >
                  Like ({q.vote_count})
                </Button>
                <ShareMenu url={url} text={q.title} />
                <Button asChild variant="link" className={cn(TEXT_LINK, "h-auto p-0 text-base")}>
                  <a href={reportLink(url)}>Report</a>
                </Button>
                {isAsker && !editing && (
                  <>
                    <Button
                      variant="link"
                      className={cn(TEXT_LINK, "h-auto p-0 text-base")}
                      onClick={() => (setTitle(q.title), setEditing(true))}
                    >
                      Edit title
                    </Button>
                    <ConfirmDelete
                      what="question"
                      onConfirm={() =>
                        remove.mutate(id, {
                          onSuccess: () => navigate(`/community/${slug}`),
                          onError: () => toast.error("Failed to delete question"),
                        })
                      }
                    >
                      <Button variant="link" className={cn(TEXT_LINK, "h-auto p-0 text-base")}>
                        Delete
                      </Button>
                    </ConfirmDelete>
                  </>
                )}
              </div>
            </article>
          )}

          <section className="mt-12">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-2xl font-bold">
                {list.length} {list.length === 1 ? "reply" : "replies"}
              </h2>
              <ToggleGroup
                type="single"
                value={sort}
                onValueChange={(v) =>
                  v &&
                  setParams((p) => (v === "top" ? p.delete("sort") : p.set("sort", v), p), {
                    replace: true,
                  })
                }
                spacing={2}
                aria-label="Sort replies"
              >
                {SORTS.map((s) => (
                  <ToggleGroupItem
                    key={s.value}
                    value={s.value}
                    className={cn(CHIP_PILL, "text-base")}
                  >
                    {s.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
            {canNest && tree.length > 0 && (
              <p className="mt-2 text-base text-muted-foreground">
                Select a line to collapse a branch
              </p>
            )}

            <div className="mt-6">
              {answers.isLoading ? (
                <Skeleton className="h-24 w-full" />
              ) : (
                <ReplyTree
                  nodes={tree}
                  questionId={id}
                  askerId={q?.author_id ?? ""}
                  canNest={canNest}
                  requireLogin={requireLogin}
                />
              )}
            </div>
          </section>

          <section className={cn(CARD, "mt-12 p-6")}>
            <h2 className="mb-4 text-xl font-bold">Your answer</h2>
            {user ? (
              <ReplyForm
                label="Your answer"
                rows={6}
                placeholder="Share your knowledge and help others..."
                submitLabel="Post answer"
                pending={create.isPending}
                onSubmit={postAnswer}
              />
            ) : (
              <p className="text-base">
                Please{" "}
                <Button type="button" variant="link" onClick={requireLogin}>
                  log in
                </Button>{" "}
                to answer this question.
              </p>
            )}
          </section>
        </main>

        <aside className="space-y-6 lg:sticky lg:top-[var(--site-header-clearance)] lg:self-start">
          {list.length > 0 && (
            <section className={cn(CARD, "p-5")}>
              <h2 className="mb-3 text-xl font-bold">Jump to</h2>
              <ul className="space-y-2 text-base">
                {bestId && (
                  <li>
                    <a href={`#reply-${bestId}`} className={TEXT_LINK}>
                      Best answer
                    </a>
                  </li>
                )}
                <li>
                  <a href={`#reply-${latestId}`} className={TEXT_LINK}>
                    Latest reply
                  </a>
                </li>
              </ul>
            </section>
          )}
          {more.length > 0 && (
            <section className={cn(CARD, "p-5")}>
              <h2 className="mb-3 text-xl font-bold">More in {q?.topics?.name}</h2>
              <ul className="space-y-3 text-base">
                {more.map((r) => (
                  <li key={r.id}>
                    <Link to={`/community/${slug}/question/${r.id}`} className={TEXT_LINK}>
                      {r.title}
                    </Link>
                    <span className="block text-muted-foreground">
                      {r.answer_count} {r.answer_count === 1 ? "reply" : "replies"}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
