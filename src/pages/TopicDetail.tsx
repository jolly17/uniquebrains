import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import BackButton from "@/components/BackButton";
import { useAuth } from "@/context/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";
import { BTN_PRIMARY, BTN_SECONDARY, ERROR_BOX } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { getQuestionsByTopic, getTopicBySlug } from "@/services/communityService";

type Topic = { name: string; description: string; cover_image_url: string };
type Question = {
  id: string;
  title: string;
  is_anonymous: boolean;
  is_answered: boolean;
  created_at: string;
  vote_count: number | null;
  answer_count: number | null;
  view_count: number | null;
  profiles?: { first_name: string; last_name: string };
};

const SORTS = [
  { value: "recent", label: "Recent" },
  { value: "popular", label: "Popular" },
  { value: "unanswered", label: "Unanswered" },
];

const PAGE = "min-h-screen bg-[#f8f9fa] dark:bg-[#111827]";
const INK = "text-[color:light-dark(#2C3744,#f3f4f6)]";

export default function TopicDetail() {
  const { slug = "" } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [topic, setTopic] = useState<Topic | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sortBy, setSortBy] = useState("recent");

  useEffect(() => {
    let live = true;
    Promise.all([getTopicBySlug(slug), getQuestionsByTopic(slug, sortBy)])
      .then(([t, q]) => {
        if (!live) return;
        setTopic(t);
        setQuestions(q);
      })
      .catch((err) => {
        console.error("Error fetching topic:", err);
        if (live) setError("Failed to load topic");
      })
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [slug, sortBy]);

  const askQuestion = () => {
    const url = `/community/${slug}/ask`;
    if (!user) {
      sessionStorage.setItem("redirectAfterLogin", url);
      navigate("/login", { state: { from: url } });
      return;
    }
    navigate(url);
  };

  const changeSort = (value: string) => {
    setLoading(true);
    setSortBy(value);
  };

  if (loading) {
    return (
      <div className={PAGE}>
        <p role="status" className="sr-only">
          Loading...
        </p>
        <div aria-hidden="true">
          <Skeleton className="h-[400px] rounded-none max-md:h-[300px]" />
          <div className="relative z-1 mx-auto -mt-[60px] max-w-[1200px] px-5 pb-[60px] max-md:mt-5">
            <div className="rounded-2xl bg-[color:light-dark(white,#1f2937)] shadow-[0_2px_8px_rgba(0,0,0,0.08)]">
              <div className="flex items-center justify-between px-8 py-6 max-md:p-5">
                <Skeleton className="h-7 w-40" />
                <Skeleton className="h-9 w-64 max-md:hidden" />
              </div>
              {Array.from({ length: 4 }, (_, i) => (
                <div
                  key={i}
                  className="space-y-3 border-t border-[color:light-dark(#f0f0f0,#374151)] p-8 max-md:p-5"
                >
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-4 w-64" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !topic) {
    return (
      <div className={PAGE}>
        <div className={ERROR_BOX}>{error || "Topic not found"}</div>
        <Link to="/community" className={BTN_SECONDARY}>
          Back to Community
        </Link>
      </div>
    );
  }

  return (
    <div className={PAGE}>
      <div
        style={{ backgroundImage: `url(${topic.cover_image_url})` }}
        className="relative h-[400px] bg-cover bg-center max-md:h-[300px]"
      >
        <div className="absolute inset-0 flex items-center justify-center bg-linear-to-b from-black/40 to-black/70">
          <div className="max-w-[900px] px-5 py-10 text-center text-white">
            <BackButton to="/community" label="Back to Community" variant="light" />
            <h1 className="mb-4 text-[48px] font-bold [text-shadow:0_2px_4px_rgba(0,0,0,0.3)] max-md:text-[32px]">
              {topic.name}
            </h1>
            <p className="mb-8 text-[18px] leading-[1.6] text-[#6b7280] opacity-95 max-md:text-[16px]">
              {topic.description}
            </p>
            <button
              type="button"
              onClick={askQuestion}
              className="cursor-pointer rounded-xl bg-linear-135 from-[#667eea] to-[#764ba2] px-10 py-4 text-[18px] font-semibold text-white shadow-[0_4px_12px_rgba(102,126,234,0.4)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_6px_20px_rgba(102,126,234,0.5)] max-md:px-6 max-md:py-3 max-md:text-[16px]"
            >
              Ask a Question
            </button>
          </div>
        </div>
      </div>

      <div className="relative z-1 mx-auto -mt-[60px] max-w-[1200px] px-5 pb-[60px] max-md:mt-5">
        <div className="flex items-center justify-between rounded-t-2xl bg-[color:light-dark(white,#1f2937)] px-8 py-6 shadow-[0_2px_8px_rgba(0,0,0,0.08)] max-md:flex-col max-md:items-start max-md:gap-4 max-md:p-5">
          <h2 className={cn("m-0 text-[24px] max-md:text-[20px]", INK)}>
            {questions.length} Questions
          </h2>
          <div className="flex gap-2 max-md:w-full max-md:justify-between">
            {SORTS.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => changeSort(s.value)}
                className={cn(
                  "cursor-pointer rounded-lg border-2 border-transparent bg-[#f5f7fa] px-5 py-2 text-[14px] font-semibold text-[#5C7A99] transition-all duration-300 hover:bg-[#e8ecf1] max-md:flex-1 max-md:px-3 max-md:text-[13px] dark:bg-[#374151] dark:text-[#e5e7eb]",
                  sortBy === s.value &&
                    "border-[#667eea] bg-linear-135 from-[#667eea] to-[#764ba2] text-white dark:text-white",
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {questions.length === 0 ? (
          <div className="rounded-b-2xl bg-white px-10 py-20 text-center shadow-[0_2px_8px_rgba(0,0,0,0.08)] dark:bg-[#1f2937]">
            <div className="mb-6 text-[64px]">💬</div>
            <h3 className="mb-3 text-[28px] text-[#2C3744] dark:text-foreground">
              No questions yet
            </h3>
            <p className="mb-8 text-[16px] text-[#5C7A99]">
              Be the first to ask a question in this topic!
            </p>
            <button type="button" onClick={askQuestion} className={BTN_PRIMARY}>
              Ask the First Question
            </button>
          </div>
        ) : (
          <div className="rounded-b-2xl bg-[color:light-dark(white,#1f2937)] shadow-[0_2px_8px_rgba(0,0,0,0.08)]">
            {questions.map((q) => (
              <Link
                key={q.id}
                to={`/community/${slug}/question/${q.id}`}
                className="mb-6 flex flex-col gap-4 rounded-2xl border-b border-[color:light-dark(#f0f0f0,#374151)] bg-[color:light-dark(white,#1f2937)] p-8 text-inherit shadow-[0_4px_20px_rgba(0,0,0,0.08)] transition-[background] duration-300 last:border-b-0 hover:bg-[color:light-dark(#f8f9fa,#374151)] max-md:p-5"
              >
                <div className="flex-1">
                  <h3
                    className={cn(
                      "mb-3 text-[20px] leading-[1.4] font-semibold max-md:text-[18px]",
                      INK,
                    )}
                  >
                    {q.title}
                  </h3>
                  <div className="flex items-center gap-4 text-[14px] text-[#5C7A99]">
                    <span className="font-semibold">
                      {q.is_anonymous
                        ? "Anonymous"
                        : `${q.profiles?.first_name} ${q.profiles?.last_name}`}
                    </span>
                    <span>{new Date(q.created_at).toLocaleDateString("en-US")}</span>
                  </div>
                </div>
                <div className="flex gap-5 text-[14px] text-[#5C7A99] max-md:flex-wrap">
                  <Stat value={q.vote_count} label="votes" />
                  <Stat value={q.answer_count} label="answers" answered={q.is_answered} />
                  <Stat value={q.view_count} label="views" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({
  value,
  label,
  answered,
}: {
  value: number | null;
  label: string;
  answered?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 rounded-lg bg-[color:light-dark(#f5f7fa,#111827)] px-3 py-1.5 text-[color:light-dark(#1f2937,#f9fafb)]",
        answered &&
          "bg-[color:light-dark(#d4edda,rgb(46_204_113/0.15))] text-[color:light-dark(#155724,#86efac)]",
      )}
    >
      <span
        className={cn(
          "text-[16px] font-bold",
          answered ? "text-[color:light-dark(#155724,#86efac)]" : INK,
        )}
      >
        {value || 0}
      </span>
      <span className="mt-1 text-[14.4px] font-medium tracking-[0.5px] text-[#5C7A99] lowercase max-md:text-[12px]">
        {label}
      </span>
    </div>
  );
}
