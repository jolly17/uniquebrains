import { SquaresFour as Squares } from "@phosphor-icons/react";
import Fuse from "fuse.js";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import CourseCard, { type CourseSummary } from "@/components/CourseCard";
import PageHero, {
  HERO_ACTIONS,
  HERO_BTN_PRIMARY,
  HERO_BTN_SECONDARY,
} from "@/components/PageHero";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useAuth } from "@/context/AuthContext";
import { BTN_LIP, CHIP } from "@/lib/styles";
import { getCategoryPictogram } from "@/utils/courseImageGenerator";
import { getUserFriendlyMessage } from "@/lib/errorHandler";
import { cn } from "@/lib/utils";
import { addBreadcrumb } from "@/lib/sentry";
import { getAllPublishedCourses } from "@/services/courseService";

const CATEGORIES = [
  { value: "all", label: "All" },
  { value: "performing-arts", label: "Performing Arts" },
  { value: "visual-arts", label: "Visual Arts" },
  { value: "parenting", label: "Parenting" },
  { value: "academics", label: "Academics" },
  { value: "language", label: "Language" },
  { value: "spirituality", label: "Spirituality" },
  { value: "lifeskills", label: "Life Skills" },
  { value: "hobbies", label: "Hobbies & Fun" },
  { value: "networking", label: "Networking" },
];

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

  const fuse = useMemo(
    () =>
      new Fuse(courses, {
        keys: ["title", "description", "instructorName"],
        threshold: 0.35,
        ignoreLocation: true,
      }),
    [courses],
  );
  const matches = search.trim() ? fuse.search(search.trim()).map((r) => r.item) : courses;
  const filtered = matches.filter((c) => category === "all" || c.category === category);

  return (
    <>
      <SEO
        title="Free Courses for Neurodivergent Learners | UniqueBrains"
        description="Explore free courses taught by passionate instructors who celebrate unique learning styles. From arts to academics, find courses designed for neurodivergent children and adults."
        keywords="neurodiversity courses, free online learning, ADHD courses, autism education, special education courses, neurodivergent learning"
      />
      <div className="min-h-screen">
        <PageHero
          title="Discover Courses"
          subtitle="Here every brain learns differently. Explore free courses taught by passionate instructors who celebrate unique learning styles."
        >
          {user && (
            <div className={HERO_ACTIONS}>
              <Link to="/courses/my-courses" className={HERO_BTN_PRIMARY}>
                My Courses
              </Link>
              <Link to="/teach/create-course" className={HERO_BTN_SECONDARY}>
                Create Course
              </Link>
            </div>
          )}
        </PageHero>

        <div className="mb-8 flex flex-col gap-4">
          <Input
            type="search"
            aria-label="Search courses"
            placeholder="Search by title, topic or teacher"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-12 max-w-xl bg-(--surface) text-base md:text-base"
          />
          <ToggleGroup
            type="single"
            value={category}
            onValueChange={(v) => v && setCategory(v)}
            spacing={2}
            aria-label="Category"
            className="flex-wrap gap-2 pb-1"
          >
            {CATEGORIES.map((c) => {
              const Pictogram = c.value === "all" ? Squares : getCategoryPictogram(c.value);
              return (
                <ToggleGroupItem key={c.value} value={c.value} className={cn(CHIP, "gap-2")}>
                  <Pictogram aria-hidden="true" weight="duotone" size={22} />
                  {c.label}
                </ToggleGroupItem>
              );
            })}
          </ToggleGroup>
        </div>

        {loading ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-6 max-md:grid-cols-1">
            <p role="status" className="sr-only">
              Loading courses...
            </p>
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-80 rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Failed to load courses</EmptyTitle>
              <EmptyDescription>{error}</EmptyDescription>
            </EmptyHeader>
            <Button size="lg" className={BTN_LIP.default} onClick={() => setRetry((n) => n + 1)}>
              Try Again
            </Button>
          </Empty>
        ) : filtered.length > 0 ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-6 max-md:grid-cols-1">
            {filtered.map((c) => (
              <CourseCard key={c.id} course={c} />
            ))}
          </div>
        ) : (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>No courses found matching your criteria</EmptyTitle>
              <EmptyDescription>
                {courses.length === 0
                  ? "No courses have been published yet. Check back soon!"
                  : "Try a different search or category."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>
    </>
  );
}
