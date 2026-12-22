import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { DashboardEmpty } from "@/components/Dashboard";
import { PageContainer } from "@/components/page";
import StarRating from "@/components/StarRating";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/AuthContext";
import { TAP } from "@/lib/styles";
import { getCareReviewsBy, getCareReviewsFor, getCourseReviewsBy } from "@/services/dashboardService";

// two halves of one dashboard page, e.g. "As a learner" and "As a teacher". ?as= picks the second
export function TwoParts({
  first,
  second,
}: {
  first: { label: string; content: ReactNode };
  second: { key: string; label: string; content: ReactNode };
}) {
  const [params, setParams] = useSearchParams();
  const value = params.get("as") === second.key ? second.key : "first";
  return (
    <Tabs
      value={value}
      onValueChange={(next) => setParams(next === "first" ? {} : { as: next })}
      className="gap-0"
    >
      <div className="px-4 pt-6 sm:px-6 md:px-12 md:pt-8">
        <TabsList className="h-auto w-full sm:w-fit">
          <TabsTrigger value="first" className="h-10 flex-1 px-6 text-base sm:flex-none">
            {first.label}
          </TabsTrigger>
          <TabsTrigger value={second.key} className="h-10 flex-1 px-6 text-base sm:flex-none">
            {second.label}
          </TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="first">{first.content}</TabsContent>
      <TabsContent value={second.key}>{second.content}</TabsContent>
    </Tabs>
  );
}

// the extra sections under a reused page, with the same side padding
export const Extra = ({ children }: { children: ReactNode }) => (
  <PageContainer className="pt-0 md:pt-0">{children}</PageContainer>
);

const LINK = `font-bold text-primary underline underline-offset-4 ${TAP}`;
const date = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

type Row = {
  id: string;
  rating: number;
  text?: string | null;
  created_at: string;
  title: string;
  to?: string;
  note?: string;
};

function ReviewList({ title, rows, empty }: { title: string; rows: Row[]; empty: ReactNode }) {
  return (
    <section className="mb-12">
      <h2 className="mb-6 text-2xl font-bold">{title}</h2>
      {rows.length === 0 ? (
        empty
      ) : (
        <ul className="m-0 flex list-none flex-col gap-4 p-0">
          {rows.map((r) => (
            <li key={r.id} className="rounded-2xl border-2 border-edge bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {r.to ? (
                  <Link to={r.to} className={LINK}>
                    {r.title}
                  </Link>
                ) : (
                  <span className="font-bold">{r.title}</span>
                )}
                <StarRating rating={r.rating} />
              </div>
              {r.text && <p className="mt-2 mb-0 text-base text-muted-foreground">{r.text}</p>}
              <p className="mt-2 mb-0 text-sm text-muted-foreground">
                {date(r.created_at)}
                {r.note ? ` · ${r.note}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

type CourseRef = { id: string; title: string } | null;
type PlaceRef = { id: string; name: string; milestone: string } | null;

export function CourseReviewsGiven() {
  const { user } = useAuth();
  const { data = [] } = useQuery({
    queryKey: ["dashboard", "course-reviews-by", user?.id],
    queryFn: () => getCourseReviewsBy(user!.id),
    enabled: !!user,
  });
  const rows: Row[] = data.map((r) => {
    const c = r.courses as unknown as CourseRef;
    return {
      id: r.id,
      rating: r.rating,
      text: r.comment,
      created_at: r.created_at,
      title: c?.title ?? "Course",
      to: c ? `/courses/${c.id}` : undefined,
    };
  });
  return (
    <ReviewList
      title="Reviews you wrote"
      rows={rows}
      empty={<DashboardEmpty text="You haven't reviewed a course yet." />}
    />
  );
}

export function CareReviewsGiven() {
  const { user } = useAuth();
  const { data = [] } = useQuery({
    queryKey: ["dashboard", "care-reviews-by", user?.id],
    queryFn: () => getCareReviewsBy(user!.id),
    enabled: !!user,
  });
  const rows: Row[] = data.map((r) => {
    const p = r.care_resources as unknown as PlaceRef;
    return {
      id: r.id,
      rating: r.rating,
      text: r.review_text,
      created_at: r.created_at,
      title: p?.name ?? "Care listing",
      to: p ? `/care/${p.milestone}/${p.id}` : undefined,
      note: r.is_approved ? undefined : "Waiting for approval",
    };
  });
  return (
    <ReviewList
      title="Reviews you wrote"
      rows={rows}
      empty={<DashboardEmpty text="You haven't reviewed a care listing yet." />}
    />
  );
}

export function CareReviewsReceived({ resourceIds }: { resourceIds: string[] }) {
  const { data = [] } = useQuery({
    queryKey: ["dashboard", "care-reviews-for", resourceIds],
    queryFn: () => getCareReviewsFor(resourceIds),
    enabled: resourceIds.length > 0,
  });
  const rows: Row[] = data.map((r) => {
    const p = r.care_resources as unknown as PlaceRef;
    return {
      id: r.id,
      rating: r.rating,
      text: r.review_text,
      created_at: r.created_at,
      title: p?.name ?? "Care listing",
      to: p ? `/care/${p.milestone}/${p.id}` : undefined,
      note: `by ${r.reviewer_name}${r.reply ? " · you replied" : " · reply on the listing page"}`,
    };
  });
  return (
    <ReviewList
      title="Reviews on your listings"
      rows={rows}
      empty={<DashboardEmpty text="Your listings don't have any reviews yet." />}
    />
  );
}
