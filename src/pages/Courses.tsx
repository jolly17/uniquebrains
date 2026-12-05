import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import CourseCard, { type CourseSummary } from "@/components/CourseCard";
import PageHero, {
  HERO_ACTIONS,
  HERO_BTN_PRIMARY,
  HERO_BTN_SECONDARY,
} from "@/components/PageHero";
import SEO from "@/components/SEO";
import { useAuth } from "@/context/AuthContext";
import { getUserFriendlyMessage } from "@/lib/errorHandler";
import { addBreadcrumb } from "@/lib/sentry";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { getAllPublishedCourses } from "@/services/courseService";
import COURSE_CATEGORIES from "@/data/categories.json";

const CATEGORIES = [{ value: "all", label: "All", icon: "🌟" }, ...COURSE_CATEGORIES];

export default function Courses() {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let live = true;
    addBreadcrumb({
      category: "navigation",
      message: "Courses page loaded",
      level: "info",
      data: { retryCount: retry },
    });
    getAllPublishedCourses()
      .then((data: CourseSummary[]) => {
        if (!live) return;
        setCourses(data);
        setError("");
      })
      .catch((err: unknown) => {
        console.error("Error fetching courses:", err);
        if (live) setError(getUserFriendlyMessage(err as Error));
      })
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [retry]);

  const term = search.toLowerCase();
  const filtered = courses.filter(
    (c) =>
      (c.title.toLowerCase().includes(term) || c.description.toLowerCase().includes(term)) &&
      (category === "all" || c.category === category),
  );

  return (
    <>
      <SEO
        title="Free Courses for Neurodivergent Learners | UniqueBrains"
        description="Explore free courses taught by passionate instructors who celebrate unique learning styles. From arts to academics, find courses designed for neurodivergent children and adults."
        keywords="neurodiversity courses, free online learning, ADHD courses, autism education, special education courses, neurodivergent learning"
      />
      <div className="min-h-screen bg-(--color-off-white) dark:bg-[#111827]">
        <PageHero
          title="📚 Discover Courses"
          subtitle="Here every brain learns differently. Explore free courses taught by passionate instructors who celebrate unique learning styles."
        >
          {user && (
            <div className={HERO_ACTIONS}>
              <Link to="/courses/my-courses" className={HERO_BTN_PRIMARY}>
                📖 My Courses
              </Link>
              <Link to="/teach/create-course" className={HERO_BTN_SECONDARY}>
                ✏️ Create Course
              </Link>
            </div>
          )}
        </PageHero>

        <div className="my-8 flex flex-col gap-6 max-md:mt-6">
          <input
            type="text"
            placeholder="Search courses..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-(--border-color) bg-(--background-light) px-5 py-3.5 text-[1rem] focus:border-(--primary-color) focus:outline-none"
          />
          <div className="flex flex-wrap gap-3">
            {CATEGORIES.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setCategory(c.value)}
                className={cn(
                  "cursor-pointer rounded-[2rem] border border-(--border-color) bg-(--background-light) px-5 py-2 font-medium text-(--text-primary) transition-all duration-200 hover:border-(--primary-color) hover:text-(--primary-color) dark:bg-[#374151] dark:text-[#e5e7eb]",
                  category === c.value &&
                    "border-(--primary-color) bg-(--primary-color) text-white hover:text-white dark:bg-[#4f46e5] dark:text-white",
                )}
              >
                {c.icon} {c.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <>
            <p role="status" className="sr-only">
              Loading courses...
            </p>
            <div
              aria-hidden="true"
              className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] items-start gap-8 max-md:grid-cols-1"
            >
              {Array.from({ length: 6 }, (_, i) => (
                <div
                  key={i}
                  className="overflow-hidden rounded-(--radius-xl) bg-(--background-light) shadow-(--shadow-card) dark:bg-[#1f2937]"
                >
                  <Skeleton className="h-40 w-full rounded-none" />
                  <div className="flex flex-col gap-2 p-3.5">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : error ? (
          <div className="mx-auto my-8 max-w-[500px] rounded-lg bg-white p-12 text-center text-(--text-secondary) shadow-[0_2px_8px_rgba(0,0,0,0.1)] dark:bg-[#1f2937]">
            <div className="mb-4 text-[3rem]">😕</div>
            <h2 className="mb-4 text-[#333] dark:text-[#e5e7eb]">Failed to load courses</h2>
            <p className="mb-8 text-[#666] dark:text-[#9ca3af]">{error}</p>
            <button
              type="button"
              onClick={() => setRetry((n) => n + 1)}
              className="cursor-pointer rounded-md bg-[#667eea] px-6 py-3 text-[1rem] font-medium text-white"
            >
              Try Again
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] items-start gap-8 max-md:grid-cols-1">
            {filtered.length > 0 ? (
              filtered.map((c) => <CourseCard key={c.id} course={c} />)
            ) : (
              <div className="col-span-full px-8 py-16 text-center text-(--text-secondary)">
                <p>No courses found matching your criteria</p>
                {courses.length === 0 && (
                  <p className="mt-4 text-[#6b7280]">
                    No courses have been published yet. Check back soon!
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
