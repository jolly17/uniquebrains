import { useEffect, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";

import { type CourseSummary } from "@/components/CourseCard";
import CourseCarousel from "@/components/CourseCarousel";
import ErrorState from "@/components/ErrorState";
import PageErrorBoundary from "@/components/PageErrorBoundary";
import { PageContainer } from "@/components/page";
import StarRating from "@/components/StarRating";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CARD, HEADING } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { getUserFriendlyMessage } from "@/lib/errorHandler";
import { supabase } from "@/lib/supabase";
import { getProfileById } from "@/services/profileService";
import { getAllPublishedCourses } from "@/services/courseService";

type Instructor = {
  first_name: string;
  last_name: string;
  role: string;
  avatar_url?: string | null;
  expertise?: string[] | null;
  bio?: string | null;
};
type Course = CourseSummary & { instructor_id: string; is_published?: boolean };
type Review = {
  id: string;
  course_id: string;
  rating: number;
  comment: string;
  created_at: string;
  profiles: { first_name: string | null; last_name: string | null } | null;
  courses: { title: string } | null;
};

function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="flex flex-col items-center gap-2 text-primary-foreground">
      {value}
      <span className="mt-1 text-sm font-medium lowercase opacity-90">
        {label}
      </span>
    </div>
  );
}

const statValue = (n: number) => <span className="mb-1 text-3xl font-bold">{n}</span>;

function InstructorProfileContent() {
  const { instructorId = "" } = useParams();
  const [instructor, setInstructor] = useState<Instructor | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!instructorId) return;
    let live = true;

    (async () => {
      try {
        const [person, theirs]: [Instructor, Course[]] = await Promise.all([
          getProfileById(instructorId),
          getAllPublishedCourses(instructorId),
        ]);
        if (person.role !== "instructor") throw new Error("This profile is not an instructor");

        let found: Review[] = [];
        if (theirs.length) {
          const { data, error } = await supabase
            .from("reviews")
            .select(
              "*, profiles:student_id (id, first_name, last_name, avatar_url), courses:course_id (id, title)",
            )
            .in(
              "course_id",
              theirs.map((c) => c.id),
            )
            .eq("is_published", true)
            .order("created_at", { ascending: false });
          // reviews are a nice-to-have, the page still works without them
          if (!error) found = (data ?? []) as unknown as Review[];
        }

        if (!live) return;
        setInstructor(person);
        setCourses(theirs);
        setReviews(found);
        setError("");
      } catch (err) {
        console.error("Error fetching instructor data:", err);
        if (live) setError(getUserFriendlyMessage(err as Error));
      } finally {
        if (live) setLoading(false);
      }
    })();

    return () => {
      live = false;
    };
  }, [instructorId, retry]);

  if (loading) {
    return (
      <PageContainer>
        <p role="status" className="sr-only">
          Loading instructor profile...
        </p>
        <div aria-hidden="true">
          <div className={cn(CARD, "mb-12 bg-primary p-6 text-primary-foreground md:p-10")}>
            <div className="flex items-center gap-8 max-tablet:flex-col">
              <Skeleton className="size-[150px] shrink-0 rounded-full max-sm:size-[120px]" />
              <div className="flex w-full flex-1 flex-col gap-4 max-tablet:items-center">
                <Skeleton className="h-10 w-1/2" />
                <Skeleton className="h-8 w-40 rounded-[2rem]" />
                <div className="mt-4 flex gap-12 max-tablet:gap-8">
                  {[0, 1, 2].map((i) => (
                    <Skeleton key={i} className="h-12 w-20" />
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className={cn(CARD, "mb-12 flex flex-col gap-3 p-6 md:p-8")}>
            <Skeleton className="mb-2 h-8 w-1/3" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-2/3" />
          </div>
        </div>
      </PageContainer>
    );
  }

  if (error || !instructor) {
    return (
      <PageContainer>
        <ErrorState
          message={error || "Instructor not found"}
          onRetry={() => setRetry((n) => n + 1)}
        />
      </PageContainer>
    );
  }

  const name = `${instructor.first_name} ${instructor.last_name}`;
  const rating = reviews.length
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  return (
    <PageContainer>
      <div className={cn(CARD, "mb-12 bg-primary p-6 text-primary-foreground md:p-10")}>
        <div className="flex items-center gap-8 max-tablet:flex-col max-tablet:text-center">
          <div className="size-32 shrink-0 overflow-hidden rounded-full border-4 border-primary-foreground/30 md:size-36">
            {instructor.avatar_url ? (
              <img src={instructor.avatar_url} alt={name} className="size-full object-cover" />
            ) : (
              <div className="flex size-full items-center justify-center bg-primary-foreground/15 text-4xl font-bold">
                {instructor.first_name[0]}
                {instructor.last_name[0]}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="mb-4 text-3xl font-bold break-words md:text-4xl">
              {name}
            </h1>
            <div className="mb-6 flex flex-wrap items-center gap-4 max-tablet:justify-center">
              <Badge variant="outline" className="border-primary-foreground/40 text-primary-foreground">
                👨‍🏫 Instructor
              </Badge>
              {!!instructor.expertise?.length && (
                <span className="flex items-center gap-2 opacity-95">
                  🎯 {instructor.expertise.join(", ")}
                </span>
              )}
            </div>
            <div className="mt-8 flex flex-wrap gap-6 max-tablet:justify-center sm:gap-8 md:gap-12">
              <Stat value={statValue(courses.length)} label="courses" />
              <Stat value={statValue(reviews.length)} label="reviews" />
              <Stat value={<StarRating rating={rating} />} label={`${rating.toFixed(1)} rating`} />
            </div>
          </div>
        </div>
      </div>

      <div className={cn(CARD, "mb-12 p-6 md:p-8")}>
        <h2 className={cn(HEADING, "mb-4")}>About {instructor.first_name}</h2>
        <p className="text-lg leading-relaxed whitespace-pre-wrap text-muted-foreground">
          {instructor.bio || "This instructor hasn't added a bio yet."}
        </p>
      </div>

      {courses.length > 0 && (
        <div className="mb-12">
          <h2 className={cn(HEADING, "mb-8")}>Courses by {instructor.first_name}</h2>
          <CourseCarousel courses={courses} />
        </div>
      )}

      <div className={cn(CARD, "p-6 md:p-8")}>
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
              <div
                key={r.id}
                className={cn(CARD, "p-6 shadow-none")}
              >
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
              </div>
            ))}
          </div>
        )}
      </div>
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
