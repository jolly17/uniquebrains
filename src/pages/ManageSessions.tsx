import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";

import { useCourse } from "@/apis/courses";
import {
  useCourseEnrollments,
  useCourseSessions,
  useCreateSession,
  useDeleteSession,
  useSeedSessions,
  useUpdateSession,
  type Session,
} from "@/apis/teaching";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { FormField } from "@/components/common/FormField";
import { FIELD_GRID } from "@/components/CourseForm";
import InfoBanner from "@/components/InfoBanner";
import TimeInput from "@/components/TimeInput";
import { Badge } from "@/components/ui/badge";
import { PageContainer } from "@/components/page";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { CARD, HEADING } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { DAY_NAMES } from "@/services/sessionService";

type Course = {
  selected_days?: string[] | null;
  session_time?: string | null;
  session_duration?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  has_end_date?: boolean | null;
  meeting_link?: string | null;
};
const byDate = (a: Session, b: Session) => +new Date(a.session_date) - +new Date(b.session_date);
const isoDay = (d: Date) => d.toISOString().split("T")[0];

// first date on or after `from` that falls on one of the course days, two weeks out at most
function nextCourseDay(days: string[], from: Date) {
  const d = new Date(from);
  for (let i = 0; i < 14; i++) {
    if (days.includes(DAY_NAMES[d.getDay()])) return isoDay(d);
    d.setDate(d.getDate() + 1);
  }
  return "";
}

export default function ManageSessions() {
  const { courseId = "" } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [editing, setEditing] = useState<string | null>(null);
  const [edit, setEdit] = useState({ title: "", date: "", time: "", duration: "60" });
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [draft, setDraft] = useState({ date: "", time: "", topic: "" });

  const courseQuery = useCourse(courseId);
  const sessionsQuery = useCourseSessions(courseId, user?.id);
  const enrollmentsQuery = useCourseEnrollments(courseId, user?.id);
  const course: Course | undefined = courseQuery.data;
  const sessions = sessionsQuery.data ?? [];
  const studentCount = (enrollmentsQuery.data ?? []).filter((e) => e.profiles).length;

  // only seed once everything is in, enrollments double as the owner check
  const ready = !!enrollmentsQuery.data && !sessionsQuery.isFetching;
  const seed = useSeedSessions(courseId, user?.id, ready ? course : undefined, sessionsQuery.data);
  const update = useUpdateSession(courseId, user?.id);
  const removal = useDeleteSession(courseId, user?.id);
  const creation = useCreateSession(courseId, user?.id);

  const failed =
    seed.isError ||
    [courseQuery, sessionsQuery, enrollmentsQuery].some((q) => q.isError && !q.data);

  if (!failed && seed.isPending) {
    return (
      <PageContainer>
        <p role="status" className="sr-only">
          Loading sessions...
        </p>
        <div aria-hidden="true" className={cn(CARD, "p-4 sm:p-6")}>
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-10 w-full sm:w-52" />
          </div>
          <div className="flex flex-col gap-4">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className={cn(CARD, "flex flex-col gap-4 p-4 shadow-none md:flex-row md:gap-6")}
              >
                <Skeleton className="h-24 w-full md:w-32" />
                <div className="flex flex-1 flex-col justify-center gap-2">
                  <Skeleton className="h-5 w-1/2" />
                  <Skeleton className="h-4 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </PageContainer>
    );
  }

  if (failed || !course || !user) {
    return (
      <PageContainer>
        <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 p-12 text-center text-destructive">
          <p role="alert" className="text-lg">
            {failed ? "Failed to load course data" : "Course not found"}
          </p>
          <Button type="button" onClick={() => navigate("/instructor/dashboard")}>
            Back to dashboard
          </Button>
        </div>
      </PageContainer>
    );
  }

  const startEdit = (s: Session) => {
    const at = new Date(s.session_date);
    setEditing(s.id);
    setEdit({
      title: s.title || "",
      date: isoDay(at),
      time: at.toTimeString().slice(0, 5),
      duration: String(s.duration_minutes || 60),
    });
  };

  const saveEdit = (id: string) => {
    // an empty date or time can't become a timestamp
    const at = new Date(`${edit.date}T${edit.time}`);
    if (Number.isNaN(+at)) return toast.error("Failed to update session");
    const updates = {
      title: edit.title,
      session_date: at.toISOString(),
      duration_minutes: parseInt(edit.duration),
    };
    update.mutate({ id, updates }, { onSuccess: () => setEditing(null) });
  };

  const openCreate = () => {
    // prefill with the next course day after the last session
    const last = [...sessions].sort(byDate).at(-1);
    const from = last ? new Date(+new Date(last.session_date) + 86_400_000) : new Date();
    setDraft({
      date: nextCourseDay(course.selected_days ?? [], from),
      time: course.session_time || "",
      topic: "",
    });
    setCreating(true);
  };

  const create = () => {
    if (!draft.date || !draft.time) return toast.error("Please fill in date and time");
    creation.mutate(
      {
        title: draft.topic || "Session",
        description: "",
        session_date: new Date(`${draft.date}T${draft.time}`).toISOString(),
        duration_minutes: course.session_duration || 60,
        student_id: null,
      },
      { onSuccess: () => setCreating(false) },
    );
  };

  return (
    <PageContainer>
      <div className={cn(CARD, "p-4 sm:p-6")}>
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className={cn(HEADING, "text-2xl")}>Group sessions schedule</h2>
          <Button type="button" onClick={openCreate}>
            + Create single session
          </Button>
        </div>

        <div className="flex flex-col gap-4">
          {sessions.map((s) => {
            const at = new Date(s.session_date);
            return (
              <div
                key={s.id}
                className={cn(CARD, "flex flex-col gap-4 p-4 shadow-none md:flex-row md:gap-6")}
              >
                <div className="flex flex-col items-center justify-center gap-1 rounded-xl bg-muted p-3 md:w-36 md:shrink-0">
                  <div className="text-center font-semibold">
                    {at.toLocaleDateString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {at.toLocaleTimeString("en-US", {
                      hour: "numeric",
                      minute: "2-digit",
                      hour12: true,
                    })}
                  </div>
                  <div className="mt-1 text-sm font-medium text-primary">
                    👥 {studentCount} students
                  </div>
                </div>

                <div className="flex min-w-0 flex-1 items-center">
                  {editing === s.id ? (
                    <div className="flex w-full flex-col gap-4">
                      <Input
                        type="text"
                        value={edit.title}
                        onChange={(e) => setEdit({ ...edit, title: e.target.value })}
                        placeholder="Enter session topic..."
                        aria-label="Session topic"
                        autoFocus
                        className="h-10 min-w-0"
                      />
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <Input
                          type="date"
                          value={edit.date}
                          onChange={(e) => setEdit({ ...edit, date: e.target.value })}
                          aria-label="Date"
                          className="h-10 min-w-0"
                        />
                        <Input
                          type="time"
                          value={edit.time}
                          onChange={(e) => setEdit({ ...edit, time: e.target.value })}
                          aria-label="Time"
                          className="h-10 min-w-0"
                        />
                        <Input
                          type="number"
                          value={edit.duration}
                          onChange={(e) => setEdit({ ...edit, duration: e.target.value })}
                          placeholder="Duration (min)"
                          aria-label="Duration in minutes"
                          min="15"
                          step="15"
                          className="h-10 min-w-0"
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          onClick={() => saveEdit(s.id)}
                          className="flex-1 sm:flex-none"
                        >
                          Save
                        </Button>
                        <Button
                          type="button"
                          onClick={() => setEditing(null)}
                          variant="outline"
                          className="flex-1 sm:flex-none"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex w-full flex-col gap-4 lg:flex-row lg:items-center">
                      <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
                        {s.title?.trim() ? (
                          <>
                            <div className="font-medium break-words">{s.title}</div>
                            <Badge variant="secondary">✓ Ready</Badge>
                          </>
                        ) : (
                          <>
                            <div className="text-muted-foreground italic">No topic set yet</div>
                            <Badge variant="outline">⚠ Pending</Badge>
                          </>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {course.meeting_link && (
                          <Button asChild>
                            <a href={course.meeting_link} target="_blank" rel="noopener noreferrer">
                              Join meeting
                            </a>
                          </Button>
                        )}
                        <Button type="button" onClick={() => startEdit(s)} variant="outline">
                          {s.title ? "Edit" : "Set details"}
                        </Button>
                        <Button
                          type="button"
                          onClick={() => setDeleting(s.id)}
                          variant="destructive"
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create new session</DialogTitle>
          </DialogHeader>

          <div className="flex flex-col gap-5">
            <div className={FIELD_GRID}>
              <FormField label="Date *" id="date" hint="Prefilled based on course schedule">
                <Input
                  id="date"
                  type="date"
                  value={draft.date}
                  onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                  min={isoDay(new Date())}
                  className="h-10"
                />
              </FormField>
              <FormField label="Time *" id="time" hint="Prefilled from course schedule">
                <TimeInput
                  name="time"
                  value={draft.time}
                  onChange={(e) => setDraft({ ...draft, time: e.target.value })}
                />
              </FormField>
            </div>

            <FormField label="Session topic (optional)" id="topic">
              <Input
                id="topic"
                type="text"
                value={draft.topic}
                onChange={(e) => setDraft({ ...draft, topic: e.target.value })}
                placeholder="e.g., Review scales and introduce new piece"
                className="h-10"
              />
            </FormField>

            <InfoBanner icon>
              This session will be visible to all enrolled students. Meeting link will use the
              course default.
            </InfoBanner>
          </div>

          <DialogFooter className="max-sm:flex-col-reverse">
            <Button type="button" onClick={() => setCreating(false)} variant="outline">
              Cancel
            </Button>
            <Button type="button" onClick={create}>
              Create session
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {deleting && (
        <ConfirmDialog
          title="Delete this session?"
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            removal.mutate(deleting);
            setDeleting(null);
          }}
        >
          <p>This can't be undone.</p>
        </ConfirmDialog>
      )}
    </PageContainer>
  );
}
