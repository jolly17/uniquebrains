import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import {
  useAnswers,
  useCountView,
  useCreateAnswer,
  useDeleteQuestion,
  useRemoveQuestionImage,
  useQuestion,
  useQuestions,
  useUpdateQuestion,
  useVote,
} from "@/apis/community";
import { useIsMine } from "@/apis/myPosts";
import { authorName } from "@/components/community/format";
import { buildTree, type Answer, type ReplySort } from "@/components/community/replies";
import SEO, { BASE_URL } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import type { ReplyValues } from "@/schema/community";

import { AnswerBox } from "./components/answer-box";
import { QuestionArticle } from "./components/question-article";
import { QuestionHeader } from "./components/question-header";
import { JumpTo, QuestionSidebar } from "./components/question-sidebar";
import { RepliesSection } from "./components/replies-section";
import { SORTS } from "./constants";

const describe = (title: string, topic?: string) =>
  `${title}${topic ? ` Answers and advice from the ${topic} community` : " Answers and advice from the community"} on UniqueBrains.`;

// QAPage structured data for Google's Q&A rich result, only valid when there is an answer
function qaPage(
  q: {
    title: string;
    vote_count?: number;
    created_at: string;
    is_anonymous?: boolean;
    profiles?: { first_name?: string; last_name?: string } | null;
  },
  list: Answer[],
  url: string,
) {
  const answer = (a: Answer) => ({
    "@type": "Answer",
    text: a.content,
    url: `${url}#reply-${a.id}`,
    dateCreated: a.created_at,
    upvoteCount: a.vote_count ?? 0,
    author: {
      "@type": "Person",
      name: authorName(a.is_anonymous, a.profiles),
    },
  });
  const best = list.find((a) => a.is_best_answer);
  const rest = list.filter((a) => a !== best);
  return {
    "@context": "https://schema.org",
    "@type": "QAPage",
    mainEntity: {
      "@type": "Question",
      name: q.title,
      text: q.title,
      answerCount: list.length,
      upvoteCount: q.vote_count ?? 0,
      dateCreated: q.created_at,
      author: {
        "@type": "Person",
        name: authorName(q.is_anonymous, q.profiles),
      },
      ...(best && { acceptedAnswer: answer(best) }),
      ...(rest.length && { suggestedAnswer: rest.map(answer) }),
    },
  };
}

export default function QuestionDetail() {
  const { slug = "", id = "" } = useParams();
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params, setParams] = useSearchParams();
  const question = useQuestion(id);
  const answers = useAnswers(id);
  const isMine = useIsMine();
  const related = useQuestions(
    { topicId: question.data?.topic_id, sort: "popular", page: 1 },
    !!question.data?.topic_id,
  );
  useCountView(id);
  const vote = useVote();
  const create = useCreateAnswer();
  const update = useUpdateQuestion();
  const remove = useDeleteQuestion();
  const removePhoto = useRemoveQuestionImage();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");

  const sort = (SORTS.find((s) => s.value === params.get("sort"))?.value ?? "top") as ReplySort;
  const list = useMemo<Answer[]>(() => answers.data ?? [], [answers.data]);
  const tree = useMemo(() => buildTree(list, sort), [list, sort]);
  // parent_id only comes back once the migration has run
  const canNest = list.length === 0 || list.some((a) => "parent_id" in a);

  const requireLogin = () => {
    navigate("/login", { state: { from: pathname } });
  };

  if (question.isError) {
    return (
      <div className="mx-auto max-w-page px-6 py-24 text-center md:px-12">
        <SEO title="Question not found | UniqueBrains" noindex />
        <h1 className="text-3xl font-bold">Question not found</h1>
        <Button asChild size="pill" className="mt-6">
          <Link to="/community">Back to Community</Link>
        </Button>
      </div>
    );
  }

  const q = question.data;
  const more = (related.data?.rows ?? []).filter((r) => r.id !== id).slice(0, 5);
  const bestId = list.find((a) => a.is_best_answer)?.id;
  const latestId = [...list].sort((a, b) => b.created_at.localeCompare(a.created_at))[0]?.id;
  const url = `${BASE_URL}${pathname}`;
  const isAsker = isMine(q?.public_author_id, q?.id);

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

  const postAnswer = ({ content, anonymous, image }: ReplyValues, reset: () => void) => {
    if (!user) return requireLogin();
    create.mutate(
      { question_id: id, author_id: user.id, content, is_anonymous: anonymous, imageFile: image },
      { onSuccess: reset, onError: () => toast.error("Failed to post answer") },
    );
  };

  const onVote = () =>
    user
      ? vote.mutate({ kind: "question", id }, { onError: () => toast.error("Failed to vote") })
      : requireLogin();

  const deleteQuestion = () =>
    remove.mutate(id, {
      onSuccess: () => navigate(`/community/${slug}`),
      onError: () => toast.error("Failed to delete question"),
    });

  const removeQuestionPhoto = () =>
    removePhoto.mutate(
      { id, url: q!.image_url! },
      { onError: () => toast.error("Failed to remove photo") },
    );

  return (
    <>
      {q && (
        <SEO
          title={`${q.title} | UniqueBrains`}
          description={describe(q.title, q.topics?.name)}
          jsonLd={list.length ? qaPage(q, list, url) : undefined}
        />
      )}
      <QuestionHeader slug={slug} id={id} topic={q?.topics?.name} title={q?.title} />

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
            <QuestionArticle
              q={q}
              slug={slug}
              url={url}
              isAsker={isAsker}
              onRemovePhoto={profile?.role === "admin" ? removeQuestionPhoto : undefined}
              editing={editing}
              setEditing={setEditing}
              title={title}
              setTitle={setTitle}
              saveTitle={saveTitle}
              onVote={onVote}
              onDelete={deleteQuestion}
            />
          )}

          {list.length > 0 && (
            <JumpTo bestId={bestId} latestId={latestId} className="mt-6 lg:hidden" />
          )}

          <RepliesSection
            count={list.length}
            sort={sort}
            onSort={(v) =>
              setParams((p) => (v === "top" ? p.delete("sort") : p.set("sort", v), p), {
                replace: true,
              })
            }
            loading={answers.isLoading}
            tree={tree}
            questionId={id}
            isAsker={isAsker}
            canNest={canNest}
            requireLogin={requireLogin}
          />

          <AnswerBox
            signedIn={!!user}
            pending={create.isPending}
            onSubmit={postAnswer}
            requireLogin={requireLogin}
          />
        </main>

        <QuestionSidebar
          slug={slug}
          topic={q?.topics?.name}
          hasReplies={list.length > 0}
          bestId={bestId}
          latestId={latestId}
          more={more}
        />
      </div>
    </>
  );
}
