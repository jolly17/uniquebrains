import type { ReactNode } from "react";
import { Link, useParams } from "react-router-dom";

import { useAnswersBy, useCardsOf } from "@/apis/professional";
import { useInstructorProfile } from "@/apis/teaching";
import { type CourseSummary } from "@/components/CourseCard";
import CourseCarousel from "@/components/CourseCarousel";
import ErrorState from "@/components/ErrorState";
import PageErrorBoundary from "@/components/PageErrorBoundary";
import { PageContainer } from "@/components/page";
import SEO from "@/components/SEO";
import StarRating from "@/components/StarRating";
import VerifiedBadge, { ADVICE_DISCLAIMER, VerificationLink } from "@/components/VerifiedBadge";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { HEADING, TAP } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { getUserFriendlyMessage } from "@/lib/errorHandler";
function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="flex flex-col items-center gap-2 text-primary-foreground">
      {value}
      <span className="mt-1 text-sm font-medium lowercase opacity-90">{label}</span>
    </div>
  );
}

const statValue = (n: number) => <span className="mb-1 text-3xl font-bold">{n}</span>;

function InstructorProfileContent() {
  const { instructorId = "" } = useParams();
  const { data, isPending, error, refetch } = useInstructorProfile(instructorId);
  const verified = !!data?.instructor.is_verified_professional;
  const cards = useCardsOf(verified ? instructorId : "").data ?? [];
  const answers = useAnswersBy(instructorId, verified).data ?? [];

  if (isPending) {
    return (
      <PageContainer>
        <p role="status" className="sr-only">
          Loading instructor profile...
        </p>
        <div aria-hidden="true">
          <Card variant="panel" className="mb-12 bg-primary p-6 text-primary-foreground md:p-10">
            <div className="flex items-center gap-8 max-lg:flex-col">
              <Skeleton className="size-[150px] shrink-0 rounded-full max-sm:size-[120px]" />
              <div className="flex w-full flex-1 flex-col gap-4 max-lg:items-center">
                <Skeleton className="h-10 w-1/2" />
                <Skeleton className="h-8 w-40 rounded-[2rem]" />
                <div className="mt-4 flex gap-12 max-lg:gap-8">
                  {[0, 1, 2].map((i) => (
                    <Skeleton key={i} className="h-12 w-20" />
                  ))}
                </div>
              </div>
            </div>
          </Card>
          <Card variant="panel" className="mb-12 flex flex-col gap-3 p-6 md:p-8">
            <Skeleton className="mb-2 h-8 w-1/3" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-2/3" />
          </Card>
        </div>
      </PageContainer>
    );
  }

  if (!data) {
    return (
      <PageContainer>
        <ErrorState
          message={error ? getUserFriendlyMessage(error) : "Instructor not found"}
          onRetry={() => refetch()}
        />
      </PageContainer>
    );
  }

  const { instructor, reviews } = data;
  const courses: CourseSummary[] = data.courses;
  const name = `${instructor.first_name} ${instructor.last_name}`;
  const rating = reviews.length
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  return (
    <PageContainer>
      <SEO
        title={`${name}, Instructor | UniqueBrains`}
        description={`Courses taught by ${name} on UniqueBrains${instructor.expertise?.length ? `, covering ${instructor.expertise.join(", ")}` : ""}.`}
      />
      <Card variant="panel" className="mb-12 bg-primary p-6 text-primary-foreground md:p-10">
        <div className="flex items-center gap-8 max-lg:flex-col max-lg:text-center">
          <div className="size-32 shrink-0 overflow-hidden rounded-full border-4 border-primary-foreground/30 md:size-36">
            {instructor.avatar_url ? (
              <img src={instructor.avatar_url} alt={name} loading="lazy" className="size-full object-cover" />
            ) : (
              <div className="flex size-full items-center justify-center bg-primary-foreground/15 text-4xl font-bold">
                {instructor.first_name[0]}
                {instructor.last_name[0]}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="mb-4 text-3xl font-bold break-words md:text-4xl">{name}</h1>
            <div className="mb-6 flex flex-wrap items-center gap-4 max-lg:justify-center">
              {verified && (
                <>
                  <VerifiedBadge title={instructor.professional_title} />
                  <VerificationLink />
                </>
              )}
              {courses.length > 0 && (
                <Badge
                  variant="outline"
                  className="border-primary-foreground/40 text-primary-foreground"
                >
                  👨‍🏫 Instructor
                </Badge>
              )}
              {!!instructor.expertise?.length && (
                <span className="flex items-center gap-2 opacity-95">
                  🎯 {instructor.expertise.join(", ")}
                </span>
              )}
            </div>
            <div className="mt-8 flex flex-wrap gap-6 max-lg:justify-center sm:gap-8 md:gap-12">
              <Stat value={statValue(courses.length)} label="courses" />
              <Stat value={statValue(reviews.length)} label="reviews" />
              <Stat value={<StarRating rating={rating} />} label={`${rating.toFixed(1)} rating`} />
            </div>
          </div>
        </div>
      </Card>

      <Card variant="panel" className="mb-12 p-6 md:p-8">
        <h2 className={cn(HEADING, "mb-4")}>About {instructor.first_name}</h2>
        <p className="text-lg leading-relaxed whitespace-pre-wrap text-muted-foreground">
          {instructor.bio || "No bio yet."}
        </p>
      </Card>

      {cards.length > 0 && (
        <Card variant="panel" className="mb-12 p-6 md:p-8">
          <h2 className={cn(HEADING, "mb-4")}>Care listing</h2>
          <p className="mb-4 text-base text-muted-foreground">Claimed by the provider</p>
          <ul className="flex flex-col gap-3">
            {cards.map((c) => (
              <li key={c.id}>
                <Link
                  to={`/care/${c.milestone}/${c.id}`}
                  className={`text-lg font-bold text-primary underline underline-offset-4 ${TAP}`}
                >
                  {c.name}
                </Link>
                {(c.city || c.state) && (
                  <span className="text-muted-foreground">
                    {" "}
                    {[c.city, c.state].filter(Boolean).join(", ")}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {courses.length > 0 && (
        <div className="mb-12">
          <h2 className={cn(HEADING, "mb-8")}>Courses by {instructor.first_name}</h2>
          <CourseCarousel courses={courses} />
        </div>
      )}

      {answers.length > 0 && (
        <Card variant="panel" className="mb-12 p-6 md:p-8">
          <h2 className={cn(HEADING, "mb-2")}>Recent answers</h2>
          <p className="mb-6 text-base text-muted-foreground">{ADVICE_DISCLAIMER}</p>
          <ul className="flex flex-col gap-4">
            {answers.map((a) => {
              const q = a.questions as unknown as {
                id: string;
                title: string;
                topics: { slug: string } | null;
              } | null;
              return (
                <li key={a.id} className="flex flex-col gap-1">
                  {q?.topics && (
                    <Link
                      to={`/community/${q.topics.slug}/question/${q.id}#reply-${a.id}`}
                      className={`font-bold text-primary underline underline-offset-4 ${TAP}`}
                    >
                      {q.title}
                    </Link>
                  )}
                  <p className="m-0 line-clamp-3 text-base text-muted-foreground">{a.content}</p>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {courses.length > 0 && (
        <Card variant="panel" className="p-6 md:p-8">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className={cn(HEADING, "m-0")}>Student reviews</h2>
            {reviews.length > 0 && (
              <div className="flex flex-wrap items-center gap-4">
                <StarRating rating={rating} size="large" />
                <span className="font-medium text-muted-foreground">
                  {rating.toFixed(1)} out of 5 ({reviews.length}{" "}
                  {reviews.length === 1 ? "review" : "reviews"})
                </span>
              </div>
            )}
          </div>

          {reviews.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground sm:p-12">
              <p className="m-0 text-[1.125rem]">
                No reviews yet. Be the first to review a course by this instructor!
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              {reviews.map((r) => (
                <Card variant="panel" key={r.id} className="p-6 shadow-none">
                  <div className="mb-4 flex flex-col items-start gap-3 sm:flex-row sm:justify-between">
                    <div className="min-w-0">
                      <div className="mb-1 text-base font-semibold text-foreground">
                        {r.profiles?.first_name} {r.profiles?.last_name}
                      </div>
                      <div className="mb-1 text-[0.875rem] text-muted-foreground">
                        Course:{" "}
                        <Link
                          to={`/courses/${r.course_id}`}
                          className="font-medium text-primary underline underline-offset-4"
                        >
                          {r.courses?.title || "Unknown Course"}
                        </Link>
                      </div>
                      <div className="mt-1 text-[0.875rem] text-muted-foreground">
                        {new Date(r.created_at).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </div>
                    </div>
                    <StarRating rating={r.rating} />
                  </div>
                  <p className="m-0 leading-[1.6] text-muted-foreground">{r.comment}</p>
                </Card>
              ))}
            </div>
          )}
        </Card>
      )}
    </PageContainer>
  );
}

export default function InstructorProfile() {
  return (
    <PageErrorBoundary pageName="Instructor Profile">
      <InstructorProfileContent />
    </PageErrorBoundary>
  );
}
