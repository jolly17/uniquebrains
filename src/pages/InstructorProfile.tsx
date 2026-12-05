import { useEffect, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";

import { type CourseSummary } from "@/components/CourseCard";
import CourseCarousel from "@/components/CourseCarousel";
import ErrorState from "@/components/ErrorState";
import PageErrorBoundary from "@/components/PageErrorBoundary";
import StarRating from "@/components/StarRating";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { SHEET } from "@/lib/styles";
import { cn } from "@/lib/utils";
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

function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[1.75rem] leading-none font-extrabold text-(--sec)">{value}</span>
      <span className="text-[0.9375rem] font-semibold text-(--muted-ink)">{label}</span>
    </div>
  );
}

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
      <div className="flex flex-col gap-6">
        <p role="status" className="sr-only">
          Loading instructor profile...
        </p>
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
      </div>
    );
  }

  if (error || !instructor) {
    return (
      <ErrorState
        message={error || "Instructor not found"}
        onRetry={() => setRetry((n) => n + 1)}
      />
    );
  }

  const name = `${instructor.first_name} ${instructor.last_name}`;
  const rating = reviews.length
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  return (
    <div className="flex flex-col gap-10">
      <header className="flex items-center gap-8 max-tablet:flex-col max-tablet:items-start">
        <Avatar className="size-32 shrink-0 border-[1.5px] border-(--line)">
          {instructor.avatar_url && <AvatarImage src={instructor.avatar_url} alt={name} />}
          <AvatarFallback className="bg-(--sec-tint) text-[2.5rem] font-extrabold text-(--sec)">
            {instructor.first_name[0]}
            {instructor.last_name[0]}
          </AvatarFallback>
        </Avatar>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="text-[2.5rem] text-(--ink) max-sm:text-[2rem]">{name}</h1>
            <span className="w-fit rounded-full bg-(--sec-tint) px-3 py-1 text-[0.9375rem] font-bold text-(--sec)">
              Instructor
            </span>
            {!!instructor.expertise?.length && (
              <p className="m-0 text-lg text-(--muted-ink)">{instructor.expertise.join(", ")}</p>
            )}
          </div>
          <div className="flex gap-10">
            <Stat value={courses.length} label="Courses" />
            <Stat value={reviews.length} label="Reviews" />
            <Stat value={<StarRating rating={rating} />} label={`${rating.toFixed(1)} Rating`} />
          </div>
        </div>
      </header>

      <section>
        <h2 className="mb-4 text-2xl text-(--ink)">About {instructor.first_name}</h2>
        <p className="m-0 max-w-[70ch] text-lg leading-relaxed whitespace-pre-wrap text-(--muted-ink)">
          {instructor.bio || "This instructor hasn't added a bio yet."}
        </p>
      </section>

      {courses.length > 0 && (
        <section>
          <h2 className="mb-6 text-2xl text-(--ink)">Courses by {instructor.first_name}</h2>
          <CourseCarousel courses={courses} />
        </section>
      )}

      <section>
        <div className="mb-6 flex flex-wrap items-center gap-4">
          <h2 className="text-2xl text-(--ink)">Student Reviews</h2>
          {reviews.length > 0 && (
            <div className="flex items-center gap-2">
              <StarRating rating={rating} />
              <span className="text-base text-(--muted-ink)">
                {rating.toFixed(1)} out of 5 ({reviews.length}{" "}
                {reviews.length === 1 ? "review" : "reviews"})
              </span>
            </div>
          )}
        </div>

        {reviews.length === 0 ? (
          <p className="m-0 text-base text-(--muted-ink)">
            No reviews yet. Be the first to review a course by this instructor!
          </p>
        ) : (
          <ul className="m-0 grid list-none grid-cols-2 gap-6 p-0 max-tablet:grid-cols-1">
            {reviews.map((r) => (
              <li key={r.id} className={cn(SHEET, "flex flex-col gap-3 p-5")}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col">
                    <span className="font-bold text-(--ink)">
                      {r.profiles?.first_name} {r.profiles?.last_name}
                    </span>
                    <span className="text-[0.9375rem] text-(--muted-ink)">
                      Course:{" "}
                      <Link
                        to={`/courses/${r.course_id}`}
                        className="font-semibold text-(--sec) no-underline hover:underline"
                      >
                        {r.courses?.title || "Unknown Course"}
                      </Link>
                    </span>
                  </div>
                  <StarRating rating={r.rating} size="small" />
                </div>
                <p className="m-0 text-base leading-relaxed text-(--ink)">{r.comment}</p>
                <span className="mt-auto text-[0.9375rem] text-(--muted-ink)">
                  {new Date(r.created_at).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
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
