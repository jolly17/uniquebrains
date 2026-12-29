import { Search } from "lucide-react";
import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useDebouncedCallback } from "use-debounce";

import { usePublishedCourses } from "@/apis/courses";
import CourseCard, { type CourseSummary } from "@/components/CourseCard";
import ErrorState from "@/components/ErrorState";
import FollowButton from "@/components/FollowButton";
import { PageField } from "@/components/page/PageField";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import COURSE_CATEGORIES from "@/data/categories.json";
import { useAuth } from "@/context/AuthContext";
import { section } from "@/lib/sections";
import { Card } from "@/components/ui/card";
import { DISPLAY, TAP, TEXT_LINK } from "@/lib/styles";
import { getUserFriendlyMessage } from "@/lib/errorHandler";
import { cn } from "cn";
import { scrub, trackEvent } from "@/utils/analytics";

const CHIPS = [{ value: "all", label: "All", icon: "🌟" }, ...COURSE_CATEGORIES];
const { secondary } = section("courses");

function filterCourses(courses: CourseSummary[], q: string, category: string) {
  const term = q.trim().toLowerCase();
  return courses.filter(
    (c) =>
      (category === "all" || c.category === category) &&
      (!term ||
        [c.title, c.description, c.instructorName].some((s) => s?.toLowerCase().includes(term))),
  );
}

export default function Courses() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const category = params.get("category") ?? "all";
  const { data, isLoading, error, refetch } = usePublishedCourses();

  const courses = useMemo(() => (data ?? []) as CourseSummary[], [data]);
  const shown = useMemo(() => filterCourses(courses, q, category), [courses, q, category]);

  // once they stop typing
  const trackSearch = useDebouncedCallback((value: string) => {
    if (!value.trim() || !data) return;
    const teachers = courses.map((c) => c.instructorName ?? "");
    trackEvent("search", {
      term: scrub(value, teachers),
      results: filterCourses(courses, value, category).length,
    });
  }, 1000);

  const setParam = (key: string, value: string, fallback = "") =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value && value !== fallback) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );

  return (
    <>
      <SEO
        title="Free Courses for Neurodivergent Learners | UniqueBrains"
        description="Explore free courses taught by passionate instructors who celebrate unique learning styles. From arts to academics, find courses designed for neurodivergent children and adults."
        keywords="neurodiversity courses, free online learning, ADHD courses, autism education, special education courses, neurodivergent learning"
      />

      <PageField
        sectionId="courses"
        title="Discover courses"
        description="Here every brain learns differently. Explore free courses taught by passionate instructors who celebrate unique learning styles."
      >
        {user && (
          <Button asChild size="pill">
            <Link to="/courses/my-courses">My courses</Link>
          </Button>
        )}
        <Button asChild variant="secondary" size="pill">
          <Link
            to={user ? "/teach" : "/register?next=%2Fteach"}
            onClick={() => trackEvent("start_teaching_click", { location: "courses" })}
          >
            Start teaching
          </Link>
        </Button>
      </PageField>

      <div className="mx-auto max-w-page px-6 py-12 md:px-12">
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative w-full sm:max-w-sm">
                <Search
                  aria-hidden
                  className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  type="search"
                  aria-label="Search courses"
                  placeholder="Search by title, topic or teacher"
                  value={q}
                  onChange={(e) => {
                    setParam("q", e.target.value);
                    trackSearch(e.target.value);
                  }}
                  className="h-12 w-full rounded-full border-2 border-edge bg-card pl-11 text-base shadow-xs md:text-base"
                />
              </div>
              <Select
                value={category}
                onValueChange={(v) => {
                  setParam("category", v, "all");
                  const value = v || "all";
                  trackEvent("filter_change", {
                    filter: "category",
                    value,
                    results: filterCourses(courses, q, value).length,
                  });
                }}
              >
                <SelectTrigger
                  aria-label="Category"
                  className="h-12 w-full rounded-full border-2 border-edge bg-card px-4 text-base shadow-xs sm:w-56"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CHIPS.map((c) => (
                    <SelectItem key={c.value} value={c.value} className="text-base">
                      <span aria-hidden className="mr-1.5">
                        {c.icon}
                      </span>
                      {c.value === "all" ? "All categories" : c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between gap-4 sm:justify-end">
              {!isLoading && !error && (
                <p role="status" className="text-base text-muted-foreground">
                  {shown.length} {shown.length === 1 ? "course" : "courses"}
                </p>
              )}
              {(q.trim() !== "" || category !== "all") && (
                <button
                  type="button"
                  onClick={() => setParams({}, { replace: true })}
                  className={cn(TEXT_LINK, TAP, "text-base")}
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>
          {category !== "all" && (
            <div>
              <FollowButton kind="course_category" target={category} label="Follow this category" />
            </div>
          )}
        </div>

        <div className="mt-8">
          <h2 className="sr-only">Course list</h2>
          {isLoading ? (
            <>
              <p role="status" className="sr-only">
                Loading courses...
              </p>
              <div aria-hidden className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }, (_, i) => (
                  <Skeleton key={i} className="h-72 rounded-3xl" />
                ))}
              </div>
            </>
          ) : error ? (
            <ErrorState message={getUserFriendlyMessage(error)} onRetry={() => refetch()} />
          ) : shown.length > 0 ? (
            <div
              className={cn(
                "mx-auto grid justify-center gap-x-6 gap-y-8",
                shown.length === 1
                  ? "max-w-lg grid-cols-1"
                  : shown.length === 2
                    ? "max-w-5xl grid-cols-1 md:grid-cols-2"
                    : "max-w-page grid-cols-1 md:grid-cols-2 xl:grid-cols-3",
              )}
            >
              {shown.map((c) => (
                <CourseCard key={c.id} course={c} />
              ))}
            </div>
          ) : (
            <Card
              variant="panel"
              className="mx-auto flex max-w-2xl flex-col items-center gap-3 p-8 text-center"
            >
              <span aria-hidden className="text-5xl">
                🔍
              </span>
              <h2 className="text-3xl leading-tight font-bold">
                No courses found matching your criteria
              </h2>
              <p className="text-lg text-muted-foreground">
                {!data?.length
                  ? "No courses have been published yet. Check back soon!"
                  : "Try a different search or category."}
              </p>
              {!!data?.length && (
                <Button size="pill" onClick={() => setParams({}, { replace: true })}>
                  Show all courses
                </Button>
              )}
            </Card>
          )}
        </div>
      </div>

      <section className="bg-courses">
        <div className="mx-auto max-w-page px-6 py-16 md:px-12">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className={cn(DISPLAY, "text-4xl md:text-5xl")}>
              Anyone can teach, anyone can learn
            </h2>
            <p className="mt-5 text-lg leading-relaxed md:text-xl">
              Share your expertise or discover something new with instructors who celebrate unique
              learning styles. Free courses, genuine support, and a community that gets it.
            </p>
            {secondary && (
              <Button asChild size="pill" className="mt-8">
                <Link to={secondary.to}>{secondary.label}</Link>
              </Button>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
