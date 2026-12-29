import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";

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
import { PageContainer } from "@/components/page";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { Card } from "@/components/ui/card";
import { HEADING } from "@/lib/styles";
import { cn } from "cn";
import {
  newSessionSchema,
  sessionEditSchema,
  type NewSessionValues,
  type SessionEditValues,
} from "@/schema/session";
import { inZone, parseDay, zonedTime } from "@/utils/timezoneUtils";
import { CreateSessionDialog } from "./components/create-session-dialog";
import { SessionCard } from "./components/session-card";
import { SessionsSkeleton } from "./components/sessions-skeleton";
import type { Course } from "./types";
import { byDate, isoDay, nextCourseDay } from "./utils";

export default function ManageSessions() {
  const { courseId = "" } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [editing, setEditing] = useState<string | null>(null);
  const editForm = useForm<SessionEditValues>({
    resolver: zodResolver(sessionEditSchema),
    defaultValues: { title: "", date: "", time: "", duration: "60" },
  });
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const newForm = useForm<NewSessionValues>({
    resolver: zodResolver(newSessionSchema),
    defaultValues: { date: "", time: "", topic: "" },
  });

  const courseQuery = useCourse(courseId);
  const sessionsQuery = useCourseSessions(courseId, user?.id);
  const enrollmentsQuery = useCourseEnrollments(courseId, user?.id);
  const course: Course | undefined = courseQuery.data;
  const sessions = sessionsQuery.data ?? [];
  const studentCount = (enrollmentsQuery.data ?? []).filter(
    (e) => e.profiles && e.status !== "pending",
  ).length;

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
    return <SessionsSkeleton />;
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
    editForm.reset({
      title: s.title || "",
      date: isoDay(at),
      time: at.toTimeString().slice(0, 5),
      duration: String(s.duration_minutes || 60),
    });
  };

  const saveEdit = (id: string) =>
    editForm.handleSubmit((edit) => {
      const updates = {
        title: edit.title,
        session_date: new Date(`${edit.date}T${edit.time}`).toISOString(),
        duration_minutes: parseInt(edit.duration),
      };
      update.mutate({ id, updates }, { onSuccess: () => setEditing(null) });
    })();

  const openCreate = () => {
    // prefill with the next course day after the last session
    const last = [...sessions].sort(byDate).at(-1);
    const from = last ? new Date(+new Date(last.session_date) + 86_400_000) : new Date();
    // course days and time are in the course's timezone, the form is in the browser's
    let date = nextCourseDay(course.selected_days ?? [], inZone(from, course.timezone));
    let time = course.session_time || "";
    if (date && time) {
      const [h, m] = time.split(":").map(Number);
      const at = zonedTime(parseDay(date), h, m, course.timezone);
      date = isoDay(at);
      time = at.toTimeString().slice(0, 5);
    }
    newForm.reset({ date, time, topic: "" });
    setCreating(true);
  };

  const create = newForm.handleSubmit((draft) => {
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
  });

  return (
    <PageContainer>
      <Card variant="panel" className="p-4 sm:p-6">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className={cn(HEADING, "text-2xl")}>Group sessions schedule</h2>
          <Button type="button" onClick={openCreate}>
            + Create single session
          </Button>
        </div>

        <div className="flex flex-col gap-4">
          {sessions.map((s) => (
            <SessionCard
              key={s.id}
              session={s}
              studentCount={studentCount}
              meetingLink={course.meeting_link}
              editing={editing === s.id}
              editForm={editForm}
              saving={update.isPending}
              onSave={() => saveEdit(s.id)}
              onCancel={() => setEditing(null)}
              onEdit={() => startEdit(s)}
              onDelete={() => setDeleting(s.id)}
            />
          ))}
        </div>
      </Card>

      <CreateSessionDialog
        open={creating}
        onOpenChange={setCreating}
        form={newForm}
        onCreate={create}
        saving={creation.isPending}
      />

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
