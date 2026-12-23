import { Link } from "react-router-dom";

import { useCommunityCounts, useMyAnswers, useMyQuestions } from "@/apis/dashboard";
import { DashboardEmpty, StatGrid } from "@/components/Dashboard";
import { PageContainer, PageHeader, PageTitle } from "@/components/page";
import { useAuth } from "@/context/AuthContext";
import { TAP } from "@/lib/styles";
import { Extra, TwoParts } from "@/pages/dashboard/parts";

const LINK = `font-bold text-primary underline underline-offset-4 ${TAP}`;
const NOTE = "Questions and answers you posted anonymously aren't listed here or on your profile.";

// the dashboard's community page: a score card, then your questions and your answers
export default function MyCommunity() {
  const { user } = useAuth();
  const questions = useMyQuestions(user?.id).data ?? [];
  const answers = useMyAnswers(user?.id).data ?? [];
  const { data: counts } = useCommunityCounts(user?.id);

  return (
    <>
      <PageContainer className="pb-0 md:pb-0">
        <PageHeader>
          <PageTitle>Community</PageTitle>
        </PageHeader>
        {counts && (
          <StatGrid
            className="mb-0"
            stats={[
              [counts.questions, counts.questions === 1 ? "Question asked" : "Questions asked"],
              [counts.answers, counts.answers === 1 ? "Answer given" : "Answers given"],
              [counts.best, counts.best === 1 ? "Best answer" : "Best answers"],
            ]}
          />
        )}
      </PageContainer>
      <TwoParts
        first={{
          label: "Questions",
          content: (
            <Extra>
              <div className="pt-8">
                {questions.length === 0 ? (
                  <DashboardEmpty
                    text="You haven't asked a question yet."
                    to="/community"
                    label="Ask the community"
                  />
                ) : (
                  <ul className="m-0 flex list-none flex-col gap-4 p-0">
                    {questions.map((q) => {
                      const topic = q.topics as unknown as { slug: string } | null;
                      return (
                        <li key={q.id} className="rounded-2xl border-2 border-edge bg-card p-4">
                          {topic ? (
                            <Link to={`/community/${topic.slug}/question/${q.id}`} className={LINK}>
                              {q.title}
                            </Link>
                          ) : (
                            <span className="font-bold">{q.title}</span>
                          )}
                          <p className="mt-1 mb-0 text-sm text-muted-foreground">
                            {q.answer_count} {q.answer_count === 1 ? "answer" : "answers"}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {counts && counts.questions > questions.length && (
                  <p className="mt-4 text-sm text-muted-foreground">
                    Showing your latest {questions.length} of {counts.questions} questions.
                  </p>
                )}
                <p className="mt-8 text-sm text-muted-foreground">{NOTE}</p>
              </div>
            </Extra>
          ),
        }}
        second={{
          key: "answers",
          label: "Answers",
          content: (
            <Extra>
              <div className="pt-8">
                {answers.length === 0 ? (
                  <DashboardEmpty
                    text="You haven't answered a question yet."
                    to="/community"
                    label="Help someone"
                  />
                ) : (
                  <ul className="m-0 flex list-none flex-col gap-4 p-0">
                    {answers.map((a) => {
                      const q = a.questions as unknown as {
                        id: string;
                        title: string;
                        topics: { slug: string } | null;
                      } | null;
                      return (
                        <li key={a.id} className="rounded-2xl border-2 border-edge bg-card p-4">
                          {q?.topics && (
                            <Link
                              to={`/community/${q.topics.slug}/question/${q.id}#reply-${a.id}`}
                              className={LINK}
                            >
                              {q.title}
                            </Link>
                          )}
                          <p className="mt-1 mb-0 line-clamp-3 text-base text-muted-foreground">
                            {a.content}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {counts && counts.answers > answers.length && (
                  <p className="mt-4 text-sm text-muted-foreground">
                    Showing your latest {answers.length} of {counts.answers} answers.
                  </p>
                )}
                <p className="mt-8 text-sm text-muted-foreground">{NOTE}</p>
              </div>
            </Extra>
          ),
        }}
      />
    </>
  );
}
