import { useState } from "react";
import { Link } from "react-router-dom";
import type { ColumnDef } from "@tanstack/react-table";

import {
  useArchiveCourse,
  useCareMembers,
  useLeaveTeam,
  useMyCareListings,
  useMyCareRequests,
  useMyCredentials,
  usePendingJoinCount,
  useRemoveMember,
} from "@/apis/professional";
import { useInstructorDashboard, type TaughtCourse } from "@/apis/teaching";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { StatusBadge } from "@/components/common/StatusBadge";
import {
  CourseRow,
  CourseRowActions,
  CourseRowTitle,
  DashboardEmpty,
  DashboardSection,
  META,
  StatGrid,
} from "@/components/Dashboard";
import NeurodiversityBadges from "@/components/NeurodiversityBadges";
import { PageContainer, PageDescription, PageHeader, PageTitle } from "@/components/page";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SimpleTable } from "@/components/ui/data-table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import type { CareMember, CareRequest, MyCareListing } from "@/services/professionalService";

const MONTH = 30 * 24 * 60 * 60 * 1000;
const clip = (text?: string | null) =>
  text && text.length > 150 ? `${text.slice(0, 150)}...` : text;

const when = (v: string) =>
  new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

function ManageTeamDialog({
  listing,
  currentUserId,
  onClose,
}: {
  listing: MyCareListing;
  currentUserId: string;
  onClose: () => void;
}) {
  const { data: members = [], isPending } = useCareMembers(listing.id);
  const { data: pendingJoins = 0 } = usePendingJoinCount(listing.id);
  const remove = useRemoveMember(listing.id);
  const [toRemove, setToRemove] = useState<CareMember | null>(null);

  const columns: ColumnDef<CareMember>[] = [
    {
      id: "name",
      header: "Member",
      cell: ({ row: { original: m } }) =>
        `${m.profiles?.first_name ?? ""} ${m.profiles?.last_name ?? ""}`.trim() || "Member",
    },
    {
      id: "email",
      header: "Email",
      cell: ({ row: { original: m } }) => m.profiles?.email ?? "-",
    },
    {
      id: "role",
      header: "Role",
      cell: ({ row: { original: m } }) => (
        <Badge variant="secondary">{m.role === "owner" ? "Owner" : "Practitioner"}</Badge>
      ),
    },
    {
      id: "status",
      header: "Status",
      cell: () => <StatusBadge tone="good">Active</StatusBadge>,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row: { original: m } }) =>
        m.role !== "owner" && m.user_id !== currentUserId ? (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => setToRemove(m)}
          >
            Remove
          </Button>
        ) : null,
    },
  ];

  return (
    <>
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Manage team — {listing.name}</DialogTitle>
            <DialogDescription>
              Ask an admin to transfer ownership if someone else should own this listing.
            </DialogDescription>
          </DialogHeader>

          {pendingJoins > 0 && (
            <Alert>
              <p className="text-sm">
                {pendingJoins} pending join {pendingJoins === 1 ? "request is" : "requests are"}{" "}
                waiting for credential verification before joining the team.
              </p>
            </Alert>
          )}

          {isPending ? (
            <Skeleton className="h-32 w-full rounded-xl" />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border">
              <SimpleTable columns={columns} data={members} />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {toRemove && (
        <ConfirmDialog
          title={`Remove ${toRemove.profiles?.first_name ?? "this member"} from ${listing.name}?`}
          confirmLabel="Remove"
          busyLabel="Removing..."
          busy={remove.isPending}
          onCancel={() => setToRemove(null)}
          onConfirm={() => {
            remove.mutate(toRemove.user_id, { onSuccess: () => setToRemove(null) });
          }}
        >
          <p>They will no longer appear on this listing&apos;s team.</p>
        </ConfirmDialog>
      )}
    </>
  );
}

// the dashboard shows the course half under Courses and the listing half under Care
export default function InstructorDashboard({ part }: { part?: "courses" | "care" } = {}) {
  const showCourses = part !== "care";
  const showCare = part !== "courses";
  const { user, profile } = useAuth();
  const [toArchive, setToArchive] = useState<TaughtCourse | null>(null);
  const [managingTeam, setManagingTeam] = useState<MyCareListing | null>(null);
  const [leaving, setLeaving] = useState<MyCareListing | null>(null);
  const [viewingRequest, setViewingRequest] = useState<CareRequest | null>(null);
  const [expiryLimit] = useState(() => Date.now() + MONTH);

  const { data, isPending, refetch } = useInstructorDashboard(user?.id);
  const { data: listings = [] } = useMyCareListings(user?.id);
  const { data: requests = [] } = useMyCareRequests(user?.id);
  const { data: credentials = [] } = useMyCredentials(user?.id);
  const archive = useArchiveCourse();
  const leaveTeam = useLeaveTeam(leaving?.id ?? "", user?.id ?? "");

  const courses = data?.courses ?? [];
  const stats = data?.stats;
  const reviews = data?.reviews ?? [];
  const pendingRequests = requests.filter((r) => r.status === "pending");

  const avgRating = reviews.length
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;
  const ratingValue = reviews.length >= 3 ? avgRating.toFixed(1) : "New";
  const ratingLabel = `Average rating (${reviews.length} ${reviews.length === 1 ? "review" : "reviews"})`;

  const expiringCredential = credentials.find((c) => {
    if (c.status !== "approved") return false;
    return [c.verified_until, c.license_expires_at].some(
      (d) => d && new Date(d).getTime() <= expiryLimit,
    );
  });

  return (
    <PageContainer>
      <PageHeader>
        <div className="min-w-0">
          <PageTitle>
            {part === "courses"
              ? "Courses you teach"
              : part === "care"
                ? "Care listings you manage"
                : "Professional dashboard"}
          </PageTitle>
          <PageDescription>Welcome back, {profile?.first_name || "there"}!</PageDescription>
          <NeurodiversityBadges
            profile={profile?.neurodiversity_profile}
            size="small"
            showLabel={false}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {showCare && (
            <Button asChild variant="outline" size="pill">
              <Link to="/professional/apply">Add a care listing</Link>
            </Button>
          )}
          {showCourses && (
            <Button asChild size="pill">
              <Link to="/teach/create-course">Create new course</Link>
            </Button>
          )}
        </div>
      </PageHeader>

      {expiringCredential && (
        <Alert className="mb-6 flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <p className="text-sm">
            Your {expiringCredential.profession} credential is due for renewal or re-verification
            soon.
          </p>
          <Button asChild size="sm" variant="outline">
            <Link to="/profile">Update credential</Link>
          </Button>
        </Alert>
      )}

      {!profile?.expertise?.length && (
        <div className="mb-8 flex flex-col items-start gap-4 rounded-2xl border border-border bg-muted p-4 text-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">📝</span>
            <p>
              Complete your professional profile to help families and students learn about your
              specializations
            </p>
          </div>
          <Button asChild size="pill">
            <Link to="/profile">Complete profile</Link>
          </Button>
        </div>
      )}

      {isPending ? (
        <>
          <p role="status" className="sr-only">
            Loading dashboard...
          </p>
          <div aria-hidden="true">
            <div className="mb-12 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-24 rounded-xl" />
              ))}
            </div>
            <Skeleton className="mb-6 h-8 w-40" />
            <div className="flex flex-col gap-4">
              {[0, 1, 2].map((i) => (
                <Card
                  variant="panel"
                  key={i}
                  className="flex flex-col gap-4 p-4 sm:p-6 md:flex-row md:items-center md:justify-between"
                >
                  <div className="flex flex-1 flex-col gap-3">
                    <Skeleton className="h-7 w-1/2" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-1/3" />
                  </div>
                  <Skeleton className="h-10 w-full md:w-44" />
                </Card>
              ))}
            </div>
          </div>
        </>
      ) : !data ? (
        <div className="flex flex-col items-center gap-4 p-12 text-center">
          <p>Failed to load dashboard data</p>
          <Button type="button" onClick={() => refetch()} className="mt-4">
            Retry
          </Button>
        </div>
      ) : (
        <>
          <StatGrid
            stats={[
              ...(showCourses ? [[courses.length, "Total courses"] as [number | string, string]] : []),
              ...(showCare
                ? [[listings.length + pendingRequests.length, "Total listings"] as [number | string, string]]
                : []),
              ...(showCourses ? [[ratingValue, ratingLabel] as [number | string, string]] : []),
            ]}
          />

          {showCare && (
          <div className="mb-12">
            <h2 className="mb-4 text-2xl font-bold">My listings</h2>
            {listings.length === 0 && requests.length === 0 ? (
              <DashboardEmpty
                text="You don't have any care listings yet."
                to="/professional/apply"
                label="Add a care listing"
              />
            ) : (
              <div className="flex flex-col gap-3">
                {listings.map((l) => {
                  const count = l.review_count ?? 0;
                  const placeRating =
                    count >= 3 && l.rating != null ? `${l.rating.toFixed(1)} (${count})` : "New";
                  return (
                    <Card
                      key={l.id}
                      variant="panel"
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/care/${l.milestone}/${l.id}`}
                            className="text-lg font-bold text-primary underline-offset-4 hover:underline"
                          >
                            {l.name}
                          </Link>
                          <Badge variant="secondary">
                            {l.role === "owner" ? "Owner" : "Practitioner"}
                          </Badge>
                          <StatusBadge tone="good">Live</StatusBadge>
                          {l.edits_frozen && <StatusBadge tone="bad">Edits frozen</StatusBadge>}
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {[l.city, l.state].filter(Boolean).join(", ") || l.milestone} · Place
                          rating: {placeRating}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {l.role === "owner" ? (
                          <>
                            <Button asChild size="sm" variant="outline">
                              <Link to={`/care/${l.milestone}/${l.id}`}>Edit card</Link>
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => setManagingTeam(l)}
                            >
                              Manage team
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button asChild size="sm" variant="outline">
                              <Link to={`/care/${l.milestone}/${l.id}`}>View card</Link>
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              onClick={() => setLeaving(l)}
                            >
                              Leave team
                            </Button>
                          </>
                        )}
                      </div>
                    </Card>
                  );
                })}

                {requests
                  .filter((r) => r.status !== "approved")
                  .map((r) => {
                    const reqName =
                      r.care_resources?.name ||
                      (typeof r.payload?.name === "string" ? r.payload.name : "Care listing");
                    return (
                      <Card
                        key={r.id}
                        variant="panel"
                        className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-lg font-bold">{reqName}</span>
                            <Badge variant="outline" className="capitalize">
                              {r.kind}
                            </Badge>
                            <StatusBadge tone={r.status === "pending" ? "info" : "bad"}>
                              {r.status}
                            </StatusBadge>
                          </div>
                          <p className="mt-1 text-sm text-muted-foreground">
                            Submitted {when(r.created_at)}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setViewingRequest(r)}
                        >
                          View request
                        </Button>
                      </Card>
                    );
                  })}
              </div>
            )}
          </div>

          )}

          {showCourses && (
          <DashboardSection>
            {courses.length === 0 ? (
              <DashboardEmpty
                text="You haven't created any courses yet."
                to="/teach/create-course"
                label="Create your first course"
              />
            ) : (
              <div className="flex flex-col gap-4">
                {courses.map((course) => {
                  const enrolled = stats?.enrollmentsByCourse?.[course.title]?.active || 0;
                  const waiting = stats?.enrollmentsByCourse?.[course.title]?.pending || 0;
                  const limit = course.enrollment_limit;
                  const description = clip(course.description);
                  const isArchived = course.status === "archived";

                  return (
                    <CourseRow key={course.id}>
                      <div className="min-w-0 flex-1 break-words">
                        <CourseRowTitle id={course.id} title={course.title} />
                        {description && (
                          <p className="mb-3 line-clamp-2 text-[0.875rem] leading-[1.5] text-muted-foreground">
                            {description}
                          </p>
                        )}
                        <div className="mb-4 flex flex-col gap-2">
                          <span className={META}>
                            👥 {enrolled} active{limit ? ` / ${limit}` : ""} students
                            {!!waiting && ` · ${waiting} payment pending`}
                            {!!limit && enrolled + waiting >= limit && (
                              <span className="font-semibold"> (full)</span>
                            )}
                          </span>
                          {!course.is_self_paced && course.session_duration && (
                            <span className={META}>📅 {course.session_duration} min sessions</span>
                          )}
                          {course.is_self_paced && <span className={META}>⏰ Self-paced</span>}
                          <span
                            className={`${META} rounded-full px-3 py-1 font-semibold capitalize`}
                          >
                            {isArchived
                              ? "📦 Archived"
                              : course.is_published
                                ? "🟢 Published"
                                : "📝 Draft"}
                          </span>
                        </div>
                      </div>

                      <CourseRowActions
                        primary={{
                          to: `/teach/course/${course.id}/manage`,
                          label: "Manage course",
                        }}
                        chatTo={`/teach/course/${course.id}/manage?tab=chat`}
                        meetingLink={course.meeting_link}
                        sessionsTo={`/teach/sessions/${course.id}`}
                        remove={{
                          title: isArchived ? "Restore course" : "Archive course",
                          busy: archive.isPending && archive.variables?.courseId === course.id,
                          onClick: () => setToArchive(course),
                        }}
                      />
                    </CourseRow>
                  );
                })}
              </div>
            )}
          </DashboardSection>
          )}
        </>
      )}

      {toArchive && (
        <ConfirmDialog
          title={
            toArchive.status === "archived"
              ? `Restore "${toArchive.title}"?`
              : `Archive "${toArchive.title}"?`
          }
          confirmLabel={toArchive.status === "archived" ? "Restore" : "Archive"}
          busyLabel={toArchive.status === "archived" ? "Restoring..." : "Archiving..."}
          busy={archive.isPending}
          onCancel={() => setToArchive(null)}
          onConfirm={() => {
            archive.mutate(
              { courseId: toArchive.id, archived: toArchive.status !== "archived" },
              { onSuccess: () => setToArchive(null) },
            );
          }}
        >
          <p>
            {toArchive.status === "archived"
              ? "Students will be able to enroll again."
              : "New enrollments will be hidden, while existing students and reviews stay intact."}
          </p>
        </ConfirmDialog>
      )}

      {managingTeam && user && (
        <ManageTeamDialog
          listing={managingTeam}
          currentUserId={user.id}
          onClose={() => setManagingTeam(null)}
        />
      )}

      {leaving && (
        <ConfirmDialog
          title={`Leave "${leaving.name}"?`}
          confirmLabel="Leave team"
          busyLabel="Leaving..."
          busy={leaveTeam.isPending}
          onCancel={() => setLeaving(null)}
          onConfirm={() => {
            leaveTeam.mutate(undefined, { onSuccess: () => setLeaving(null) });
          }}
        >
          <p>You will be removed from this listing&apos;s team.</p>
        </ConfirmDialog>
      )}

      {viewingRequest && (
        <Dialog open onOpenChange={(open) => !open && setViewingRequest(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Care listing request</DialogTitle>
              <DialogDescription>
                Submitted {when(viewingRequest.created_at)}
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-3 text-sm">
              <div className="flex items-center gap-2">
                <span className="font-semibold">Type:</span>
                <Badge variant="outline" className="capitalize">
                  {viewingRequest.kind}
                </Badge>
                <StatusBadge tone={viewingRequest.status === "pending" ? "info" : "bad"}>
                  {viewingRequest.status}
                </StatusBadge>
              </div>
              {viewingRequest.message && (
                <div>
                  <p className="font-semibold">Message</p>
                  <p className="text-muted-foreground">{viewingRequest.message}</p>
                </div>
              )}
              {viewingRequest.reason && (
                <div>
                  <p className="font-semibold">Admin note</p>
                  <p className="text-muted-foreground">{viewingRequest.reason}</p>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </PageContainer>
  );
}
