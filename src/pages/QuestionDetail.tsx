import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import {
  BTN_CANCEL,
  BTN_SECONDARY,
  BTN_SUBMIT,
  CHECK_LABEL,
  CHECK_TEXT,
  ERROR_BOX,
  FIELD,
} from "@/lib/styles";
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

const PAGE = "min-h-screen bg-[#f8f9fa] px-5 py-10 dark:bg-[#111827] max-md:px-4 max-md:py-5";
const INK = "text-[color:light-dark(#2C3744,#f3f4f6)]";
const META = "flex items-center gap-4 text-[14px] text-[#5C7A99]";
const CARD =
  "mb-6 rounded-2xl bg-[color:light-dark(white,#1f2937)] p-8 shadow-[0_4px_20px_rgba(0,0,0,0.08)] max-md:p-5";
const SMALL_BTN = "rounded-lg px-4 py-2 text-[14px] font-semibold transition-all duration-200";
const GREY_BTN =
  "bg-[#f0f0f0] text-black dark:bg-[#374151] dark:text-[#e5e7eb] dark:hover:bg-[#4b5563]";
const OWNER_BTN =
  "rounded-md px-4 py-2 text-[14px] font-medium whitespace-nowrap text-white transition-all duration-200";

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
  const [answerContent, setAnswerContent] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(false);
  const [title, setTitle] = useState("");
  const [editingAnswerId, setEditingAnswerId] = useState<string | null>(null);
  const [answerDraft, setAnswerDraft] = useState("");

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
      if (failMsg) alert(`${failMsg}: ${(err as Error).message}`);
    }
  };

  const vote = (answerId?: string) => {
    if (!user) return toLogin();
    // the backend toggles, so it's always an up vote
    if (answerId) act(() => voteAnswer(answerId, "up"), "Failed to vote on answer");
    else act(() => voteQuestion(id, "up"), "Failed to vote");
  };

  const submitAnswer = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return toLogin();
    if (!answerContent.trim()) return;
    setSubmitting(true);
    try {
      await createAnswer({
        question_id: id,
        author_id: user.id,
        content: answerContent.trim(),
        is_anonymous: anonymous,
      });
      setAnswerContent("");
      setAnonymous(false);
      await refresh();
    } catch (err) {
      console.error("Error submitting answer:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const share = async (platform: (typeof SHARE)[number]) => {
    const url = window.location.href;
    const text = question?.title || "Check out this question";
    const u = encodeURIComponent(url);
    if (platform === "copy") {
      try {
        await navigator.clipboard.writeText(url);
        alert("Link copied to clipboard!");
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
    setShareOpen(false);
  };

  const saveQuestion = () => {
    if (!title.trim()) return alert("Question title cannot be empty");
    act(async () => {
      await updateQuestion(id, { title: title.trim() });
      setEditingQuestion(false);
    }, "Failed to update question");
  };

  const removeQuestion = async () => {
    if (!confirm("Are you sure you want to delete this question? This action cannot be undone."))
      return;
    try {
      await deleteQuestion(id);
      navigate(`/community/${slug}`);
    } catch (err) {
      console.error("Error deleting question:", err);
      alert(`Failed to delete question: ${(err as Error).message}`);
    }
  };

  const saveAnswer = (answerId: string) => {
    if (!answerDraft.trim()) return alert("Answer content cannot be empty");
    act(async () => {
      await updateAnswer(answerId, { content: answerDraft.trim() });
      setEditingAnswerId(null);
      setAnswerDraft("");
    }, "Failed to update answer");
  };

  const removeAnswer = (answerId: string) => {
    if (!confirm("Are you sure you want to delete this answer? This action cannot be undone."))
      return;
    act(() => deleteAnswer(answerId), "Failed to delete answer");
  };

  if (loading) {
    return (
      <div className={PAGE}>
        <p role="status" className="sr-only">
          Loading...
        </p>
        <div aria-hidden="true" className="mx-auto max-w-[900px]">
          <Skeleton className="mb-6 h-4 w-56" />
          <div className={cn(CARD, "space-y-4")}>
            <Skeleton className="h-8 w-4/5" />
            <Skeleton className="h-4 w-48" />
            <Skeleton className="mt-6 h-9 w-20" />
            <Skeleton className="mt-6 h-5 w-40" />
          </div>
          <Skeleton className="mt-12 mb-6 h-7 w-32" />
          {Array.from({ length: 2 }, (_, i) => (
            <div key={i} className={cn(CARD, "space-y-3")}>
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-40" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !question) {
    return (
      <div className={PAGE}>
        <div className={ERROR_BOX}>{error || "Question not found"}</div>
        <Link to="/community" className={BTN_SECONDARY}>
          Back to Community
        </Link>
      </div>
    );
  }

  return (
    <div className={PAGE}>
      <div className="mx-auto max-w-[900px]">
        <div className="mb-6 flex items-center gap-2 text-[14px]">
          <Link to="/community" className="text-[#667eea]">
            Community
          </Link>
          <span className="text-[#999]">›</span>
          <Link to={`/community/${slug}`} className="text-[#667eea]">
            {question.topics?.name}
          </Link>
          <span className="text-[#999]">›</span>
          <span>Question</span>
        </div>

        <div
          className={cn(
            CARD,
            "flex flex-col gap-4 border-b border-[color:light-dark(#f0f0f0,#374151)] transition-[background] duration-300 hover:bg-[color:light-dark(#f8f9fa,#374151)]",
          )}
        >
          <div>
            {editingQuestion ? (
              <EditForm onSave={saveQuestion} onCancel={() => setEditingQuestion(false)}>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={300}
                  placeholder="Enter question title"
                  className={cn(FIELD, "mb-3 px-4 py-3 text-[24px] font-semibold")}
                />
              </EditForm>
            ) : (
              <>
                <h1
                  className={cn("mb-3 text-[28px] leading-[1.4] font-bold max-md:text-[22px]", INK)}
                >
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
                  className="max-w-full rounded-xl shadow-[0_4px_12px_rgba(0,0,0,0.1)]"
                />
              </div>
            )}
            <Vote count={question.vote_count} title="Like this question" onVote={() => vote()} />
          </div>

          <div className="mt-6 flex items-center justify-between border-t-2 border-[color:light-dark(#f0f0f0,#374151)] pt-6 max-md:flex-col max-md:items-start max-md:gap-4">
            <div className="flex gap-5 text-[14px] text-[#5C7A99] max-md:flex-wrap">
              <span>{question.answer_count} answers</span>
              <span>{question.view_count} views</span>
            </div>
            <div className="flex items-center gap-3">
              {isAuthor && !editingQuestion && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingQuestion(true);
                      setTitle(question.title || "");
                    }}
                    className={cn(OWNER_BTN, "bg-[#4f46e5] hover:bg-[#4338ca] max-md:flex-1")}
                  >
                    ✏️ Edit Title
                  </button>
                  <button
                    type="button"
                    onClick={removeQuestion}
                    className={cn(OWNER_BTN, "bg-[#ef4444] hover:bg-[#dc2626]")}
                  >
                    🗑️ Delete
                  </button>
                </>
              )}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShareOpen(!shareOpen)}
                  className={cn(SMALL_BTN, GREY_BTN, "inline-block px-5 hover:bg-[#e0e0e0]")}
                >
                  🔗 Share
                </button>
                {shareOpen && (
                  <div className="absolute top-full right-0 z-10 mt-2 min-w-40 rounded-xl bg-white p-2 shadow-[0_8px_24px_rgba(0,0,0,0.15)] dark:bg-[#1f2937] dark:text-[#f9fafb]">
                    {SHARE.map((p, i) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => share(p)}
                        className="block w-full rounded-md bg-transparent px-4 py-2.5 text-left text-[14px] text-black transition-[background] duration-200 hover:bg-[#f0f0f0] dark:text-[#f9fafb] dark:hover:bg-[#374151]"
                      >
                        {SHARE_LABELS[i]}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12">
          <h2 className={cn("mb-6 text-[24px] font-bold", INK)}>
            {answers.length} Answer{answers.length !== 1 ? "s" : ""}
          </h2>

          {answers.map((answer) => (
            <div
              key={answer.id}
              className={cn(CARD, answer.is_best_answer && "relative border-2 border-[#4caf50]")}
            >
              {answer.is_best_answer && (
                <div className="absolute -top-3 left-6 rounded-xl bg-[#4caf50] px-3 py-1 text-[13px] font-semibold text-white">
                  ✓ Best Answer
                </div>
              )}

              <div className="mt-6 flex flex-col gap-4">
                <div className="flex-1">
                  {editingAnswerId === answer.id ? (
                    <EditForm
                      onSave={() => saveAnswer(answer.id)}
                      onCancel={() => {
                        setEditingAnswerId(null);
                        setAnswerDraft("");
                      }}
                    >
                      <textarea
                        value={answerDraft}
                        onChange={(e) => setAnswerDraft(e.target.value)}
                        rows={6}
                        className={cn(FIELD, "mb-3 resize-y p-3 text-[15px]")}
                      />
                    </EditForm>
                  ) : (
                    <>
                      <p className={cn("text-[16px] leading-[1.7] whitespace-pre-wrap", INK)}>
                        {formatLinksInText(
                          answer.content,
                          "break-all text-[#667eea] transition-all duration-200 hover:text-[#764ba2] hover:underline",
                        )}
                      </p>
                      <div className={META}>
                        <span className="font-semibold">
                          {name(answer.is_anonymous, answer.profiles)}
                        </span>
                        <span>{day(answer.created_at)}</span>
                        {user?.id === answer.author_id && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingAnswerId(answer.id);
                                setAnswerDraft(answer.content);
                              }}
                              className={cn(
                                SMALL_BTN,
                                GREY_BTN,
                                "hover:bg-[#667eea] hover:text-white dark:hover:bg-[#667eea]",
                              )}
                            >
                              ✏️ Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => removeAnswer(answer.id)}
                              className={cn(
                                SMALL_BTN,
                                "bg-[#ffebee] text-[#c62828] hover:bg-[#c62828] hover:text-white",
                              )}
                            >
                              🗑️ Delete
                            </button>
                          </>
                        )}
                        {isAuthor && !answer.is_best_answer && (
                          <button
                            type="button"
                            onClick={() => act(() => markBestAnswer(id, answer.id))}
                            className="rounded-md bg-[#4caf50] px-3 py-1.5 text-[12px] font-semibold text-white transition-all duration-200 hover:bg-[#45a049]"
                          >
                            Mark as Best Answer
                          </button>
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

        <div className="mt-12 rounded-2xl bg-[color:light-dark(white,#1f2937)] p-8 shadow-[0_4px_20px_rgba(0,0,0,0.08)] max-md:p-5">
          <h3 className={cn("mb-5 text-[20px] font-bold", INK)}>Your Answer</h3>
          {user ? (
            <form onSubmit={submitAnswer}>
              <textarea
                value={answerContent}
                onChange={(e) => setAnswerContent(e.target.value)}
                placeholder="Share your knowledge and help others..."
                rows={8}
                required
                className={cn(FIELD, "mb-4 resize-y p-4 text-[15px]")}
              />
              <div className="relative mb-4 flex flex-col gap-3">
                <label className={CHECK_LABEL}>
                  <input
                    type="checkbox"
                    checked={anonymous}
                    onChange={(e) => setAnonymous(e.target.checked)}
                    className="mr-2 size-5 cursor-pointer"
                  />
                  <span className={CHECK_TEXT}>
                    Post anonymously (your name will not be shown publicly)
                  </span>
                </label>
              </div>
              <button type="submit" disabled={submitting} className={BTN_SUBMIT}>
                {submitting ? "Posting..." : "Post Answer"}
              </button>
            </form>
          ) : (
            <div className="rounded-xl bg-[color:light-dark(white,#1f2937)] p-10 text-center text-[color:light-dark(#5C7A99,#9ca3af)] shadow-[0_1px_3px_rgba(0,0,0,0.1)]">
              <p className="text-[1rem] text-[color:light-dark(#475569,#9ca3af)]">
                Please{" "}
                <Link to="/login" className="font-semibold text-[#667eea]">
                  log in
                </Link>{" "}
                to answer this question.
              </p>
            </div>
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
        className="relative z-1 flex cursor-pointer items-center justify-center rounded-full bg-transparent p-2 text-[32px] leading-none transition-all duration-200 hover:scale-120 hover:brightness-120 active:scale-95"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="#3b82f6">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
      </button>
      <span className={cn("min-w-10 text-center text-[18px] font-bold", INK)}>{count}</span>
    </div>
  );
}

function EditForm({
  children,
  onSave,
  onCancel,
}: {
  children: ReactNode;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="w-full">
      {children}
      <div className="flex gap-3">
        <button
          type="button"
          onClick={onSave}
          className="rounded-md bg-[#4f46e5] px-6 py-3 text-[16px] font-medium text-white transition-all duration-200 hover:bg-[#4338ca] max-md:flex-1"
        >
          Save
        </button>
        <button type="button" onClick={onCancel} className={cn(BTN_CANCEL, "max-md:flex-1")}>
          Cancel
        </button>
      </div>
    </div>
  );
}
