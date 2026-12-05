import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import BackButton from "@/components/BackButton";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ERROR_BOX, BTN_LIP, CHIP, PRESS } from "@/lib/styles";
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

const PAGE = "max-w-[56rem]";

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
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (error || !topic) {
    return (
      <div className={PAGE}>
        <div className={ERROR_BOX}>{error || "Topic not found"}</div>
        <Button
          asChild
          variant="outline"
          size="lg"
          className={cn(BTN_LIP.outline, BTN_LIP.lg, "mt-4")}
        >
          <Link to="/community">Back to Community</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className={PAGE}>
      <BackButton to="/community" label="Back to Community" />
      <header className="mb-8">
        <h1 className="mb-3 text-[2.5rem] text-(--ink) max-md:text-[2rem]">{topic.name}</h1>
        <p className="mb-6 max-w-[70ch] text-lg leading-relaxed text-(--muted-ink)">
          {topic.description}
        </p>
        <Button size="lg" onClick={askQuestion} className={cn(BTN_LIP.default, BTN_LIP.lg)}>
          Ask a Question
        </Button>
      </header>

      <div className="mb-4 flex items-center justify-between gap-4 max-md:flex-col max-md:items-start">
        <h2 className="m-0 text-2xl text-(--ink)">{questions.length} Questions</h2>
        <ToggleGroup
          type="single"
          spacing={2}
          value={sortBy}
          onValueChange={(v) => v && changeSort(v)}
          className="gap-2 pb-1 max-md:w-full"
        >
          {SORTS.map((s) => (
            <ToggleGroupItem key={s.value} value={s.value} className={cn(CHIP, "max-md:flex-1")}>
              {s.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {questions.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No questions yet</EmptyTitle>
            <EmptyDescription>Be the first to ask a question in this topic!</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button size="lg" onClick={askQuestion} className={cn(BTN_LIP.default, BTN_LIP.lg)}>
              Ask the First Question
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="flex flex-col gap-3">
          {questions.map((q) => (
            <Link
              key={q.id}
              to={`/community/${slug}/question/${q.id}`}
              className={cn(PRESS, "flex flex-col gap-3 p-4")}
            >
              <h3 className="m-0 text-xl leading-snug text-(--ink)">{q.title}</h3>
              <div className="flex items-center gap-4 text-(--muted-ink)">
                <span className="font-semibold">
                  {q.is_anonymous
                    ? "Anonymous"
                    : `${q.profiles?.first_name} ${q.profiles?.last_name}`}
                </span>
                <span>{new Date(q.created_at).toLocaleDateString("en-US")}</span>
              </div>
              <div className="flex flex-wrap gap-3">
                <Stat value={q.vote_count} label="votes" />
                <Stat value={q.answer_count} label="answers" answered={q.is_answered} />
                <Stat value={q.view_count} label="views" />
              </div>
            </Link>
          ))}
        </div>
      )}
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
        "flex items-center gap-1.5 rounded-lg bg-(--surface-2) px-3 py-1.5 text-(--ink)",
        answered && "bg-(--color-success-light)",
      )}
    >
      <span className="text-base font-bold">{value || 0}</span>
      <span className="text-[0.9375rem] text-(--muted-ink)">{label}</span>
    </div>
  );
}
