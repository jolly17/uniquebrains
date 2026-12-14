import { useNavigate } from "react-router-dom";

import { usePublishedCourses } from "@/apis/courses";
import { useSavedItems } from "@/apis/saved";
import CourseCard, { type CourseSummary } from "@/components/CourseCard";
import { DashboardEmpty } from "@/components/Dashboard";
import ErrorState from "@/components/ErrorState";
import { PageContainer, PageHeader, PageTitle } from "@/components/page";
import ResourceCard from "@/components/ResourceCard";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { getUserFriendlyMessage } from "@/lib/errorHandler";

export default function SavedItems() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const saved = useSavedItems(user?.id);
  const published = usePublishedCourses();
  const error = saved.error ?? published.error;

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

    if (!courses.length && !resources.length) {
      return (
        <DashboardEmpty
          text="You haven't saved anything yet."
          to="/courses"
          label="Browse courses"
        />
      );
    }

    return (
      <div className="flex flex-col gap-12">
        {courses.length > 0 && (
          <section>
            <h2 className="mb-6 text-2xl font-bold">Courses</h2>
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {courses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          </section>
        )}
        {resources.length > 0 && (
          <section>
            <h2 className="mb-6 text-2xl font-bold">Care resources</h2>
            <div className="grid gap-4 lg:grid-cols-2">
              {resources.map((r) => (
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
          </section>
        )}
      </div>
    );
  };

  return (
    <PageContainer>
      <PageHeader>
        <PageTitle>Saved</PageTitle>
      </PageHeader>
      {body()}
    </PageContainer>
  );
}
