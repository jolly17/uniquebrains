import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";

import { confirm } from "@/components/confirm";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { ERROR_BOX, BTN_LIP, SHEET } from "@/lib/styles";
import { cn } from "@/lib/utils";
import {
  createAnswer,
  deleteAnswer,
  deleteQuestion,
  getAnswersByQuestion,
  getQuestionById,
  markBestAnswer,
  updateAnswer,
  updateQuestion,
  voteAnswer,
  voteQuestion,
} from "@/services/communityService";
import { formatLinksInText } from "@/utils/linkFormatter";

type Profile = { first_name: string; last_name: string };
type Question = {
  title: string;
  author_id: string;
  is_anonymous?: boolean;
  created_at: string;
  image_url: string | null;
  vote_count: number;
  answer_count: number;
  view_count: number;
  profiles?: Profile;
  topics?: { name: string };
};
type Answer = {
  id: string;
  author_id: string;
  content: string;
  is_anonymous: boolean;
  is_best_answer: boolean;
  created_at: string;
  vote_count: number;
  profiles?: Profile;
};

const SHARE = ["facebook", "twitter", "linkedin", "whatsapp", "copy"] as const;
const SHARE_LABELS = ["Facebook", "Twitter", "LinkedIn", "WhatsApp", "Copy Link"];

const INK = "text-(--ink)";
const META = "flex flex-wrap items-center gap-4 text-(--muted-ink)";
const PANEL = `${SHEET} mb-6 p-6 max-md:p-5`;

const answerSchema = z.object({
  content: z.string().trim().min(1, "Write an answer first"),
  anonymous: z.boolean(),
});
type AnswerValues = z.infer<typeof answerSchema>;

const name = (anon: boolean | undefined, p?: Profile) =>
  anon ? "Anonymous" : `${p?.first_name} ${p?.last_name}`;
const day = (iso: string) => new Date(iso).toLocaleDateString("en-US");

export default function QuestionDetail() {
  const { slug, id = "" } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [question, setQuestion] = useState<Question | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingQuestion, setEditingQuestion] = useState(false);
  const [editingAnswerId, setEditingAnswerId] = useState<string | null>(null);
  const answerForm = useForm<AnswerValues>({
    resolver: zodResolver(answerSchema),
    defaultValues: { content: "", anonymous: false },
  });

  const here = `/community/${slug}/question/${id}`;
  const isAuthor = !!user && user.id === question?.author_id;

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [q, a] = await Promise.all([getQuestionById(id), getAnswersByQuestion(id)]);
      setQuestion(q);
      setAnswers(a);
    } catch (err) {
      console.error("Error fetching question:", err);
      setError("Failed to load question");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let live = true;
    Promise.all([getQuestionById(id), getAnswersByQuestion(id)])
      .then(([q, a]) => {
        if (!live) return;
        setQuestion(q);
        setAnswers(a);
      })
      .catch((err) => {
        console.error("Error fetching question:", err);
        if (live) setError("Failed to load question");
      })
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [id]);

  const toLogin = () => {
    sessionStorage.setItem("redirectAfterLogin", here);
    navigate("/login", { state: { from: here } });
  };

  // runs an action then reloads, alerting on failure like the old page did
  const act = async (fn: () => Promise<unknown>, failMsg?: string) => {
    try {
      await fn();
      await refresh();
    } catch (err) {
      console.error(err);
      if (failMsg) toast.error(`${failMsg}: ${(err as Error).message}`);
    }
  };

  const vote = (answerId?: string) => {
    if (!user) return toLogin();
    // the backend toggles, so it's always an up vote
    if (answerId) act(() => voteAnswer(answerId, "up"), "Failed to vote on answer");
    else act(() => voteQuestion(id, "up"), "Failed to vote");
  };

  const submitAnswer = async (values: AnswerValues) => {
    if (!user) return toLogin();
    try {
      await createAnswer({
        question_id: id,
        author_id: user.id,
        content: values.content,
        is_anonymous: values.anonymous,
      });
      answerForm.reset();
      await refresh();
    } catch (err) {
      console.error("Error submitting answer:", err);
      toast.error("Failed to post answer");
    }
  };

  const share = async (platform: (typeof SHARE)[number]) => {
    const url = window.location.href;
    const text = question?.title || "Check out this question";
    const u = encodeURIComponent(url);
    if (platform === "copy") {
      try {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied to clipboard!");
      } catch (err) {
        console.error("Failed to copy:", err);
      }
    } else {
      const targets = {
        facebook: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
        twitter: `https://twitter.com/intent/tweet?url=${u}&text=${encodeURIComponent(text)}`,
        linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
        whatsapp: `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`,
      };
      window.open(targets[platform], "_blank", "width=600,height=400");
    }
  };

  const saveQuestion = (value: string) =>
    act(async () => {
      await updateQuestion(id, { title: value });
      setEditingQuestion(false);
    }, "Failed to update question");

  const removeQuestion = async () => {
    const ok = await confirm({
      title: "Delete this question?",
      description: "Are you sure you want to delete this question? This action cannot be undone.",
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteQuestion(id);
      navigate(`/community/${slug}`);
    } catch (err) {
      console.error("Error deleting question:", err);
      toast.error(`Failed to delete question: ${(err as Error).message}`);
    }
  };

  const saveAnswer = (answerId: string, value: string) =>
    act(async () => {
      await updateAnswer(answerId, { content: value });
      setEditingAnswerId(null);
    }, "Failed to update answer");

  const removeAnswer = async (answerId: string) => {
    const ok = await confirm({
      title: "Delete this answer?",
      description: "Are you sure you want to delete this answer? This action cannot be undone.",
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!ok) return;
    act(() => deleteAnswer(answerId), "Failed to delete answer");
  };

  if (loading) {
    return <Skeleton className="h-72 max-w-[56rem] rounded-xl" />;
  }

  if (error || !question) {
    return (
      <div className="flex flex-col items-start gap-4">
        <div className={ERROR_BOX}>{error || "Question not found"}</div>
        <Button asChild variant="outline" size="lg" className={cn(BTN_LIP.outline, BTN_LIP.lg)}>
          <Link to="/community">Back to Community</Link>
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="max-w-[56rem]">
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <Link to="/community" className="text-(--sec)">
            Community
          </Link>
          <span className="text-(--muted-ink)">›</span>
          <Link to={`/community/${slug}`} className="text-(--sec)">
            {question.topics?.name}
          </Link>
          <span className="text-(--muted-ink)">›</span>
          <span>Question</span>
        </div>

        <div className={cn(PANEL, "flex flex-col gap-4")}>
          <div>
            {editingQuestion ? (
              <EditForm
                initial={question.title || ""}
                label="Question title"
                placeholder="Enter question title"
                emptyMsg="Question title cannot be empty"
                onSave={saveQuestion}
                onCancel={() => setEditingQuestion(false)}
              />
            ) : (
              <>
                <h1 className={cn("mb-3 text-[1.75rem] leading-snug max-md:text-[1.4rem]", INK)}>
                  {question.title}
                </h1>
                <div className={META}>
                  <span className="font-semibold">
                    Asked by {name(question.is_anonymous, question.profiles)}
                  </span>
                  <span>{day(question.created_at)}</span>
                </div>
              </>
            )}
          </div>

          <div className="mt-6 flex flex-col gap-4">
            {question.image_url && (
              <div className="mt-5">
                <img
                  src={question.image_url}
                  alt="Question media"
                  className="max-w-full rounded-xl"
                />
              </div>
            )}
            <Vote count={question.vote_count} title="Like this question" onVote={() => vote()} />
          </div>

          <div className="mt-6 flex items-center justify-between border-t-[1.5px] border-(--line) pt-6 max-md:flex-col max-md:items-start max-md:gap-4">
            <div className="flex gap-5 text-(--muted-ink) max-md:flex-wrap">
              <span>{question.answer_count} answers</span>
              <span>{question.view_count} views</span>
            </div>
            <div className="flex items-center gap-3">
              {isAuthor && !editingQuestion && (
                <>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setEditingQuestion(true)}
                    className={cn(BTN_LIP.default, BTN_LIP.sm)}
                  >
                    Edit Title
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={removeQuestion}
                    className={cn(BTN_LIP.destructive, BTN_LIP.sm)}
                  >
                    Delete
                  </Button>
                </>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className={cn(BTN_LIP.outline, BTN_LIP.sm)}
                  >
                    Share
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {SHARE.map((p, i) => (
                    <DropdownMenuItem key={p} onSelect={() => share(p)}>
                      {SHARE_LABELS[i]}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        <div className="mt-12">
          <h2 className={cn("mb-6 text-2xl", INK)}>
            {answers.length} Answer{answers.length !== 1 ? "s" : ""}
          </h2>

          {answers.map((answer) => (
            <div
              key={answer.id}
              className={cn(PANEL, answer.is_best_answer && "relative border-(--color-success)")}
            >
              {answer.is_best_answer && (
                <div className="absolute -top-3 left-6 rounded-full bg-(--color-success) px-3 py-1 text-sm font-bold text-white">
                  Best Answer
                </div>
              )}

              <div className="mt-6 flex flex-col gap-4">
                <div className="flex-1">
                  {editingAnswerId === answer.id ? (
                    <EditForm
                      multiline
                      initial={answer.content}
                      label="Your answer"
                      emptyMsg="Answer content cannot be empty"
                      onSave={(v) => saveAnswer(answer.id, v)}
                      onCancel={() => setEditingAnswerId(null)}
                    />
                  ) : (
                    <>
                      <p
                        className={cn(
                          "max-w-[70ch] text-base leading-[1.7] whitespace-pre-wrap",
                          INK,
                        )}
                      >
                        {formatLinksInText(answer.content, "break-all text-(--sec)")}
                      </p>
                      <div className={cn(META, "mt-3")}>
                        <span className="font-semibold">
                          {name(answer.is_anonymous, answer.profiles)}
                        </span>
                        <span>{day(answer.created_at)}</span>
                        {user?.id === answer.author_id && (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingAnswerId(answer.id)}
                              className={cn(BTN_LIP.outline, BTN_LIP.sm)}
                            >
                              Edit
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              onClick={() => removeAnswer(answer.id)}
                              className={cn(BTN_LIP.destructive, BTN_LIP.sm)}
                            >
                              Delete
                            </Button>
                          </>
                        )}
                        {isAuthor && !answer.is_best_answer && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => act(() => markBestAnswer(id, answer.id))}
                            className={cn(BTN_LIP.default, BTN_LIP.sm)}
                          >
                            Mark as Best Answer
                          </Button>
                        )}
                      </div>
                    </>
                  )}
                </div>
                <Vote
                  count={answer.vote_count}
                  title="Like this answer"
                  onVote={() => vote(answer.id)}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 max-w-[56rem]">
          <h3 className={cn("mb-5 text-xl", INK)}>Your Answer</h3>
          {user ? (
            <Form {...answerForm}>
              <form
                onSubmit={answerForm.handleSubmit(submitAnswer)}
                noValidate
                className="flex flex-col gap-6"
              >
                <FormField
                  control={answerForm.control}
                  name="content"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Textarea
                          rows={8}
                          aria-label="Your answer"
                          placeholder="Share your knowledge and help others..."
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={answerForm.control}
                  name="anonymous"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center gap-3">
                      <FormControl>
                        <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                      <FormLabel className="font-semibold">
                        Post anonymously (your name will not be shown publicly)
                      </FormLabel>
                    </FormItem>
                  )}
                />
                <div>
                  <Button
                    type="submit"
                    size="lg"
                    disabled={answerForm.formState.isSubmitting}
                    className={cn(BTN_LIP.default, BTN_LIP.lg)}
                  >
                    {answerForm.formState.isSubmitting ? "Posting..." : "Post Answer"}
                  </Button>
                </div>
              </form>
            </Form>
          ) : (
            <p className="m-0 text-base text-(--muted-ink)">
              Please{" "}
              <Link to="/login" className="font-semibold text-(--sec)">
                log in
              </Link>{" "}
              to answer this question.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function Vote({ count, title, onVote }: { count: number; title: string; onVote: () => void }) {
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        title={title}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onVote();
        }}
        className="relative z-1 flex cursor-pointer items-center justify-center rounded-full bg-transparent p-2 leading-none hover:brightness-120"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="var(--sec)">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
      </button>
      <span className={cn("min-w-10 text-center text-lg font-bold", INK)}>{count}</span>
    </div>
  );
}

function EditForm({
  initial,
  label,
  multiline,
  placeholder,
  emptyMsg,
  onSave,
  onCancel,
}: {
  initial: string;
  label: string;
  multiline?: boolean;
  placeholder?: string;
  emptyMsg: string;
  onSave: (value: string) => void;
  onCancel: () => void;
}) {
  const form = useForm({
    resolver: zodResolver(z.object({ value: z.string().trim().min(1, emptyMsg) })),
    defaultValues: { value: initial },
  });

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((v) => onSave(v.value))}
        noValidate
        className="flex w-full flex-col gap-4"
      >
        <FormField
          control={form.control}
          name="value"
          render={({ field }) => (
            <FormItem>
              <FormControl>
                {multiline ? (
                  <Textarea rows={6} aria-label={label} placeholder={placeholder} {...field} />
                ) : (
                  <Input maxLength={300} aria-label={label} placeholder={placeholder} {...field} />
                )}
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex gap-3">
          <Button type="submit" className={BTN_LIP.default}>
            Save
          </Button>
          <Button type="button" variant="outline" onClick={onCancel} className={BTN_LIP.outline}>
            Cancel
          </Button>
        </div>
      </form>
    </Form>
  );
}
