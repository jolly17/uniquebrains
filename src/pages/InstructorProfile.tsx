import { useEffect, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";

import { type CourseSummary } from "@/components/CourseCard";
import CourseCarousel from "@/components/CourseCarousel";
import ErrorState from "@/components/ErrorState";
import PageErrorBoundary from "@/components/PageErrorBoundary";
import StarRating from "@/components/StarRating";
import { Skeleton } from "@/components/ui/skeleton";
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

const PAGE = "mx-auto max-w-[1200px] px-4 py-8 max-sm:px-2 max-sm:py-4";
const CARD =
  "rounded-2xl bg-white p-8 shadow-[0_4px_20px_rgba(0,0,0,0.08)] dark:bg-[#1f2937] max-sm:p-6";
const H2 = "text-[1.75rem] font-bold text-(--text-primary)";

function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="flex flex-col items-center gap-2 text-white">
      {value}
      <span className="mt-1 text-[14px] font-medium tracking-[0.5px] lowercase opacity-90">
        {label}
      </span>
    </div>
  );
}

const statValue = (n: number) => <span className="mb-1 text-[2rem] font-bold text-white">{n}</span>;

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
      <div className={PAGE}>
        <p role="status" className="sr-only">
          Loading instructor profile...
        </p>
        <div aria-hidden="true">
          <div className="mb-12 rounded-2xl bg-linear-135 from-[#667eea] to-[#764ba2] p-12 max-tablet:p-8 max-sm:p-6">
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
          <div className={`${CARD} mb-12 flex flex-col gap-3`}>
            <Skeleton className="mb-2 h-8 w-1/3" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-2/3" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !instructor) {
    return (
      <div className={PAGE}>
        <ErrorState
          message={error || "Instructor not found"}
          onRetry={() => setRetry((n) => n + 1)}
        />
      </div>
    );
  }

  const name = `${instructor.first_name} ${instructor.last_name}`;
  const rating = reviews.length
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  return (
    <div className={PAGE}>
      <div className="mb-12 rounded-2xl bg-linear-135 from-[#667eea] to-[#764ba2] p-12 text-white max-tablet:p-8 max-sm:p-6">
        <div className="flex items-center gap-8 max-tablet:flex-col max-tablet:text-center">
          <div className="size-[150px] shrink-0 overflow-hidden rounded-full border-4 border-white shadow-[0_8px_24px_rgba(0,0,0,0.2)] max-sm:size-[120px]">
            {instructor.avatar_url ? (
              <img src={instructor.avatar_url} alt={name} className="size-full object-cover" />
            ) : (
              <div className="flex size-full items-center justify-center bg-white/25 text-[3rem] font-bold text-white">
                {instructor.first_name[0]}
                {instructor.last_name[0]}
              </div>
            )}
          </div>
          <div className="flex-1">
            <h1 className="mb-4 text-[2.5rem] font-bold text-white max-tablet:text-[2rem] max-sm:text-[1.75rem]">
              {name}
            </h1>
            <div className="mb-6 flex flex-wrap items-center gap-4 max-tablet:justify-center">
              <span className="rounded-[2rem] bg-white/20 px-4 py-2 text-[0.875rem] font-semibold backdrop-blur-[10px]">
                👨‍🏫 Instructor
              </span>
              {!!instructor.expertise?.length && (
                <span className="flex items-center gap-2 text-[0.95rem] text-white opacity-95">
                  🎯 {instructor.expertise.join(", ")}
                </span>
              )}
            </div>
            <div className="mt-8 flex gap-12 max-tablet:justify-center max-tablet:gap-8 max-sm:gap-6">
              <Stat value={statValue(courses.length)} label="Courses" />
              <Stat value={statValue(reviews.length)} label="Reviews" />
              <Stat value={<StarRating rating={rating} />} label={`${rating.toFixed(1)} Rating`} />
            </div>
          </div>
        </div>
      </div>

      <div className={`${CARD} mb-12`}>
        <h2 className={`${H2} mb-4`}>About {instructor.first_name}</h2>
        <p className="text-[1.125rem] leading-[1.8] whitespace-pre-wrap text-(--text-secondary)">
          {instructor.bio || "This instructor hasn't added a bio yet."}
        </p>
      </div>

      {courses.length > 0 && (
        <div className="mb-12">
          <h2 className={`${H2} mb-8`}>Courses by {instructor.first_name}</h2>
          <CourseCarousel courses={courses} />
        </div>
      )}

      <div className={CARD}>
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 max-sm:flex-col max-sm:items-start">
          <h2 className={`${H2} m-0`}>Student Reviews</h2>
          {reviews.length > 0 && (
            <div className="flex items-center gap-4">
              <StarRating rating={rating} size="large" />
              <span className="text-[16px] font-medium text-(--text-secondary)">
                {rating.toFixed(1)} out of 5 ({reviews.length}{" "}
                {reviews.length === 1 ? "review" : "reviews"})
              </span>
            </div>
          )}
        </div>

        {reviews.length === 0 ? (
          <div className="p-12 text-center text-(--text-secondary)">
            <p className="m-0 text-[1.125rem]">
              No reviews yet. Be the first to review a course by this instructor!
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {reviews.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-[#e5e7eb] bg-[#f9fafb] p-6 transition-all duration-200 hover:border-[#d1d5db] hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] dark:border-[#374151] dark:bg-[#1f2937]"
              >
                <div className="mb-4 flex items-start justify-between">
                  <div>
                    <div className="mb-1 text-[16px] font-semibold text-(--text-primary)">
                      {r.profiles?.first_name} {r.profiles?.last_name}
                    </div>
                    <div className="mb-1 text-[0.875rem] text-(--text-secondary)">
                      Course:{" "}
                      <Link
                        to={`/courses/${r.course_id}`}
                        className="font-medium text-(--primary-color) no-underline hover:underline"
                      >
                        {r.courses?.title || "Unknown Course"}
                      </Link>
                    </div>
                    <div className="mt-1 text-[0.875rem] text-(--text-secondary)">
                      {new Date(r.created_at).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </div>
                  </div>
                  <StarRating rating={r.rating} />
                </div>
                <p className="m-0 leading-[1.6] text-(--text-secondary)">{r.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function InstructorProfile() {
  return (
    <PageErrorBoundary pageName="Instructor Profile">
      <InstructorProfileContent />
    </PageErrorBoundary>
  );
}
