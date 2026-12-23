import { Search } from "lucide-react";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { usePublishedCourses } from "@/apis/courses";
import { useSavedItems } from "@/apis/saved";
import CourseCard, { type CourseSummary } from "@/components/CourseCard";
import { DashboardEmpty } from "@/components/Dashboard";
import ErrorState from "@/components/ErrorState";
import { PageContainer, PageHeader, PageTitle } from "@/components/page";
import ResourceCard from "@/components/ResourceCard";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/AuthContext";
import { getUserFriendlyMessage } from "@/lib/errorHandler";

// only= shows one half inside a dashboard page, without the tabs or its own page wrapper
export default function SavedItems({ only }: { only?: "courses" | "care" } = {}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const saved = useSavedItems(user?.id);
  const published = usePublishedCourses();
  const error = saved.error ?? published.error;

  const pane = only ?? (params.get("type") === "care" ? "care" : "courses");
  const needle = query.trim().toLowerCase();

  const body = () => {
    if (error) {
      return (
        <ErrorState
          message={getUserFriendlyMessage(error)}
          onRetry={() => {
            saved.refetch();
            published.refetch();
          }}
        />
      );
    }

    if (!saved.data || !published.data) {
      return (
        <>
          <p role="status" className="sr-only">
            Loading your saved items...
          </p>
          <div aria-hidden="true" className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-72 rounded-3xl" />
            ))}
          </div>
        </>
      );
    }

    // saved order, skipping courses that are no longer published
    const courses = saved.data.flatMap((item) => {
      const course: CourseSummary | undefined = published.data.find((c) => c.id === item.course_id);
      return course ? [course] : [];
    });
    const resources = saved.data.flatMap((item) => item.care_resources ?? []);

    const filteredCourses = needle
      ? courses.filter((c) =>
          `${c.title} ${c.category ?? ""} ${c.instructorName ?? ""}`.toLowerCase().includes(needle),
        )
      : courses;

    const filteredResources = needle
      ? resources.filter((r) =>
          `${r.name} ${r.milestone ?? ""} ${r.description ?? ""}`
            .toLowerCase()
            .includes(needle),
        )
      : resources;

    return (
      <Tabs
        value={pane}
        onValueChange={(next) => setParams(next === "courses" ? {} : { type: next }, { replace: true })}
      >
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {!only && (
          <TabsList className="h-auto w-full sm:w-fit">
            <TabsTrigger value="courses" className="h-10 flex-1 px-5 text-base sm:flex-none">
              Courses ({courses.length})
            </TabsTrigger>
            <TabsTrigger value="care" className="h-10 flex-1 px-5 text-base sm:flex-none">
              Care ({resources.length})
            </TabsTrigger>
          </TabsList>
          )}

          <div className="relative w-full sm:max-w-xs">
            <Search
              aria-hidden="true"
              className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              aria-label="Search saved items"
              placeholder="Search saved..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-10 w-full rounded-full border border-border bg-card pl-10 text-base shadow-xs"
            />
          </div>
        </div>

        <TabsContent value="courses">
          {filteredCourses.length === 0 ? (
            <DashboardEmpty
              text={needle ? "No saved courses match your search." : "You haven't saved any courses yet."}
              to="/courses"
              label="Browse courses"
            />
          ) : (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {filteredCourses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="care">
          {filteredResources.length === 0 ? (
            <DashboardEmpty
              text={
                needle
                  ? "No saved care providers match your search."
                  : "You haven't saved any care providers yet."
              }
              to="/care"
              label="Explore care"
            />
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {filteredResources.map((r) => (
                <ResourceCard
                  key={r.id}
                  resource={{
                    ...r,
                    coordinates: r.lat != null && r.lng != null ? { lat: r.lat, lng: r.lng } : null,
                  }}
                  onClick={(id) => navigate(`/care/${r.milestone}/${id}`)}
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    );
  };

  if (only) {
    return (
      <section className="mb-12">
        <h2 className="mb-6 text-2xl font-bold">
          {only === "care" ? "Saved care listings" : "Saved courses"}
        </h2>
        {body()}
      </section>
    );
  }
  return (
    <PageContainer>
      <PageHeader>
        <PageTitle>Saved</PageTitle>
      </PageHeader>
      {body()}
    </PageContainer>
  );
}
