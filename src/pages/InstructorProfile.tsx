import { zodResolver } from "@hookform/resolvers/zod";
import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { Link, useParams } from "react-router-dom";

import {
  useAnswersBy,
  useCareListingsForProfile,
  useQuestionsBy,
  useReplyToCourseReview,
} from "@/apis/professional";
import { useInstructorProfile } from "@/apis/teaching";
import { hasPublicProfile } from "@/apis/publicProfile";
import { type CourseSummary } from "@/components/CourseCard";
import CourseCarousel from "@/components/CourseCarousel";
import ErrorState from "@/components/ErrorState";
import PageErrorBoundary from "@/components/PageErrorBoundary";
import { PageContainer } from "@/components/page";
import SEO from "@/components/SEO";
import StarRating from "@/components/StarRating";
import VerifiedBadge, { ADVICE_DISCLAIMER, VerificationLink } from "@/components/VerifiedBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { getUserFriendlyMessage } from "@/lib/errorHandler";
import { HEADING, TAP } from "@/lib/styles";
import { reviewReplySchema, type ReviewReplyValues } from "@/schema/professional";
import { cn } from "cn";
function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="flex flex-col items-center gap-2 text-primary-foreground">
      {value}
      <span className="mt-1 text-sm font-medium lowercase opacity-90">{label}</span>
    </div>
  );
}

const statValue = (n: number) => <span className="mb-1 text-3xl font-bold">{n}</span>;

function CourseReviewReplyForm({ reviewId, onDone }: { reviewId: string; onDone: () => void }) {
  const reply = useReplyToCourseReview();
  const form = useForm<ReviewReplyValues>({
    resolver: zodResolver(reviewReplySchema),
    defaultValues: { reply: "" },
  });

  const submit = form.handleSubmit((v) =>
    reply.mutate({ reviewId, reply: v.reply }, { onSuccess: onDone }),
  );

  return (
    <Form {...form}>
      <form onSubmit={submit} className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
        <FormField
          control={form.control}
          name="reply"
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <Textarea rows={2} placeholder="Write a public reply..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex gap-2">
          <Button type="submit" size="sm" isLoading={reply.isPending}>
            Post reply
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={onDone}>
            Cancel
          </Button>
        </div>
      </form>
    </Form>
  );
}

function InstructorProfileContent() {
  const { instructorId = "" } = useParams();
  const { user } = useAuth();
  const { data, isPending, error, refetch } = useInstructorProfile(instructorId);
  const verified = !!data?.instructor.is_verified_professional;
  const cards = useCareListingsForProfile(instructorId).data ?? [];
  const isOwnProfile = !!user && user.id === instructorId;
  // public only for teachers, verified professionals and people who chose "Public name and photo"
  const isPublic = !!data && hasPublicProfile(data.instructor, data.courses.length > 0);
  const publicMode = data?.instructor.identity_mode === "public";
  const answers = useAnswersBy(instructorId, isPublic).data ?? [];
  const questions = useQuestionsBy(instructorId, isPublic).data ?? [];
  const [replyingTo, setReplyingTo] = useState<string | null>(null);

  if (isPending) {
    return (
      <PageContainer>
        <p role="status" className="sr-only">
          Loading profile...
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
          message={error ? getUserFriendlyMessage(error) : "Profile not found"}
          onRetry={() => refetch()}
        />
      </PageContainer>
    );
  }

  if (!isPublic) {
    return (
      <PageContainer>
        <SEO title="Private profile | UniqueBrains" noindex />
        <Card variant="panel" className="flex flex-col items-center gap-4 p-6 text-center md:p-10">
          <h1 className={cn(HEADING, "m-0")}>This profile is private</h1>
          <p className="m-0 max-w-prose text-lg text-muted-foreground">
            {isOwnProfile
              ? "Public profiles are for people who teach a course or are verified professionals. Yours becomes public when you publish a course or get verified."
              : "This member's profile is private."}
          </p>
          {isOwnProfile && (
            <Button asChild>
              <Link to="/dashboard/profile">Profile settings</Link>
            </Button>
          )}
        </Card>
      </PageContainer>
    );
  }

  const { instructor, reviews } = data;
  const courses: CourseSummary[] = data.courses;
  const first = instructor.first_name ?? "";
  const last = instructor.last_name ?? "";
  const realName = `${first} ${last}`.trim();
  const name = publicMode
    ? instructor.public_name?.trim() || realName || "Professional"
    : realName || instructor.community_handle?.trim() || "Professional";
  const photo = publicMode
    ? instructor.public_photo_url || instructor.avatar_url
    : instructor.avatar_url;
  const shortName = publicMode ? name : first || name;
  const handle = instructor.community_handle?.trim();
  const initials = `${first[0] ?? ""}${last[0] ?? ""}`.toUpperCase() || "?";
  const hasMinReviews = reviews.length >= 3;
  const rating = reviews.length
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  return (
    <PageContainer>
      <SEO
        title={`${name}, Professional | UniqueBrains`}
        description={`Courses and care listings by ${name} on UniqueBrains${instructor.expertise?.length ? `, covering ${instructor.expertise.join(", ")}` : ""}.`}
      />
      {isOwnProfile && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-edge bg-muted p-4">
          <p className="m-0 text-base">This is your public profile. Anyone can see it.</p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="sm" variant="outline">
              <Link to="/dashboard/profile">Profile settings</Link>
            </Button>
          </div>
        </div>
      )}
      <Card variant="panel" className="mb-12 bg-primary p-6 text-primary-foreground md:p-10">
        <div className="flex items-center gap-8 max-lg:flex-col max-lg:text-center">
          <div className="size-32 shrink-0 overflow-hidden rounded-full border-4 border-primary-foreground/30 md:size-36">
            {photo ? (
              <img src={photo} alt={name} loading="lazy" className="size-full object-cover" />
            ) : (
              <div className="flex size-full items-center justify-center bg-primary-foreground/15 text-4xl font-bold">
                {initials}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="mb-4 text-3xl font-bold break-words md:text-4xl">{name}</h1>
            {!publicMode && handle && (
              <p className="-mt-2 mb-4 text-lg opacity-90">Known as {handle} in the community</p>
            )}
            <div className="mb-6 flex flex-wrap items-center gap-4 max-lg:justify-center">
              {verified && (
                <>
                  <VerifiedBadge title={instructor.professional_title} />
                  <VerificationLink />
                </>
              )}
              {(courses.length > 0 || verified || cards.length > 0) && (
                <Badge
                  variant="outline"
                  className="border-primary-foreground/40 text-primary-foreground"
                >
                  Professional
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
              <Stat
                value={
                  hasMinReviews ? (
                    <StarRating rating={rating} />
                  ) : (
                    <span className="mb-1 text-3xl font-bold">New</span>
                  )
                }
                label={hasMinReviews ? `${rating.toFixed(1)} rating` : "course rating"}
              />
            </div>
          </div>
        </div>
      </Card>

      <Card variant="panel" className="mb-12 p-6 md:p-8">
        <h2 className={cn(HEADING, "mb-4")}>About {shortName}</h2>
        <p className="text-lg leading-relaxed whitespace-pre-wrap text-muted-foreground">
          {instructor.bio || "No bio yet."}
        </p>
      </Card>

      {cards.length > 0 && (
        <Card variant="panel" className="mb-12 p-6 md:p-8">
          <h2 className={cn(HEADING, "mb-4")}>Care listings</h2>
          <ul className="flex flex-col gap-3">
            {cards.map((c) => {
              const placeReviews = c.review_count ?? 0;
              const placeRating =
                placeReviews >= 3 && c.rating != null
                  ? `${c.rating.toFixed(1)} (${placeReviews} reviews)`
                  : `New${placeReviews > 0 ? ` (${placeReviews})` : ""}`;
              return (
                <li
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3 last:border-b-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <Link
                      to={`/care/${c.milestone}/${c.id}`}
                      className={`text-lg font-bold text-primary underline underline-offset-4 ${TAP}`}
                    >
                      {c.name}
                    </Link>
                    {(c.city || c.state) && (
                      <span className="ml-2 text-muted-foreground">
                        {[c.city, c.state].filter(Boolean).join(", ")}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <Badge variant="secondary">
                      {c.role === "owner" ? "Owner" : "Practitioner"}
                    </Badge>
                    <Badge variant={c.isCurrent ? "outline" : "secondary"}>
                      {c.isCurrent ? "Current" : "Past"}
                    </Badge>
                    <span className="text-muted-foreground">Place rating: {placeRating}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {courses.length > 0 && (
        <div className="mb-12">
          <h2 className={cn(HEADING, "mb-8")}>Courses by {shortName}</h2>
          <CourseCarousel courses={courses} />
        </div>
      )}

      {questions.length > 0 && (
        <Card variant="panel" className="mb-12 p-6 md:p-8">
          <h2 className={cn(HEADING, "mb-6")}>Recent questions</h2>
          <ul className="flex flex-col gap-3">
            {questions.map((q) => {
              const topic = q.topics as unknown as { slug: string } | null;
              return (
                <li key={q.id}>
                  {topic ? (
                    <Link
                      to={`/community/${topic.slug}/question/${q.id}`}
                      className={`font-bold text-primary underline underline-offset-4 ${TAP}`}
                    >
                      {q.title}
                    </Link>
                  ) : (
                    <span className="font-bold">{q.title}</span>
                  )}
                  <span className="ml-2 text-sm text-muted-foreground">
                    {q.answer_count} {q.answer_count === 1 ? "answer" : "answers"}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {answers.length > 0 && (
        <Card variant="panel" className="mb-12 p-6 md:p-8">
          <h2 className={cn(HEADING, "mb-2")}>Recent answers</h2>
          {verified && <p className="mb-6 text-base text-muted-foreground">{ADVICE_DISCLAIMER}</p>}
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


      {(courses.length > 0 || reviews.length > 0) && (
        <Card variant="panel" className="p-6 md:p-8">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className={cn(HEADING, "m-0")}>Course reviews</h2>
            {reviews.length > 0 && (
              <div className="flex flex-wrap items-center gap-4">
                {hasMinReviews ? (
                  <>
                    <StarRating rating={rating} size="large" />
                    <span className="font-medium text-muted-foreground">
                      {rating.toFixed(1)} out of 5 ({reviews.length}{" "}
                      {reviews.length === 1 ? "review" : "reviews"})
                    </span>
                  </>
                ) : (
                  <span className="font-medium text-muted-foreground">
                    New ({reviews.length} {reviews.length === 1 ? "review" : "reviews"})
                  </span>
                )}
              </div>
            )}
          </div>

          {reviews.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground sm:p-12">
              <p className="m-0 text-[1.125rem]">
                No reviews yet. Be the first to review a course by this professional!
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              {reviews.map((r) => (
                <Card variant="panel" key={r.id} className="p-6 shadow-none">
                  <div className="mb-4 flex flex-col items-start gap-3 sm:flex-row sm:justify-between">
                    <div className="min-w-0">
                      <div className="mb-1 flex flex-wrap items-center gap-2 text-base font-semibold text-foreground">
                        <span>
                          {`${r.profiles?.first_name ?? ""} ${r.profiles?.last_name ?? ""}`.trim() ||
                            "Deleted member"}
                        </span>
                        <Badge variant="secondary" className="text-xs font-normal">
                          Enrolled student
                        </Badge>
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
                  {r.instructor_reply ? (
                    <div className="mt-3 rounded-xl border border-border bg-muted p-3 text-sm">
                      <p className="mb-1 font-semibold text-foreground">
                        Reply from {instructor.first_name}
                      </p>
                      <p className="text-muted-foreground">{r.instructor_reply}</p>
                    </div>
                  ) : isOwnProfile ? (
                    replyingTo === r.id ? (
                      <CourseReviewReplyForm
                        reviewId={r.id}
                        onDone={() => setReplyingTo(null)}
                      />
                    ) : (
                      <Button
                        type="button"
                        variant="link"
                        size="sm"
                        className="mt-2 h-auto p-0"
                        onClick={() => setReplyingTo(r.id)}
                      >
                        Reply to review
                      </Button>
                    )
                  ) : null}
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
    <PageErrorBoundary pageName="Profile">
      <InstructorProfileContent />
    </PageErrorBoundary>
  );
}
