import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle, Warning } from "@phosphor-icons/react";
import { format } from "date-fns";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";

import { confirm } from "@/components/confirm";
import { DateField, TextField, TimeField } from "@/components/CourseForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Form } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/context/AuthContext";
import { BTN_LIP } from "@/lib/styles";
import { cn } from "@/lib/utils";
import {
  createSession,
  deleteSession,
  getCourseSessions,
  updateSession,
} from "@/services/sessionService";
import { getCourseById } from "@/services/courseService";
import { getCourseEnrollments } from "@/services/enrollmentService";

type Course = {
  selected_days?: string[] | null;
  session_time?: string | null;
  session_duration?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  has_end_date?: boolean | null;
  meeting_link?: string | null;
};
type Session = {
  id: string;
  title?: string | null;
  session_date: string;
  duration_minutes?: number | null;
};

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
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

const sessionSchema = z.object({
  title: z.string(),
  date: z.string().min(1, "Please fill in date and time"),
  time: z.string().min(1, "Please fill in date and time"),
  duration: z.string(),
});
type SessionValues = z.infer<typeof sessionSchema>;

function SessionDialog({
  title,
  description,
  submitLabel,
  initial,
  withDuration,
  minDate,
  prefilled,
  placeholder,
  onClose,
  onSubmit,
}: {
  title: string;
  description?: string;
  submitLabel: string;
  initial: SessionValues;
  withDuration?: boolean;
  minDate?: string;
  // create prefills date/time from the course schedule
  prefilled?: boolean;
  placeholder: string;
  onClose: () => void;
  onSubmit: (v: SessionValues) => Promise<void>;
}) {
  const form = useForm<SessionValues>({
    resolver: zodResolver(sessionSchema),
    defaultValues: initial,
  });
  const { control } = form;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="shadow-none">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-6">
            <TextField
              control={control}
              name="title"
              label="Session Topic (Optional)"
              placeholder={placeholder}
            />
            <DateField
              control={control}
              name="date"
              label="Date *"
              min={minDate}
              hint={prefilled ? "Prefilled based on course schedule" : undefined}
            />
            <TimeField
              control={control}
              name="time"
              label="Time *"
              hint={prefilled ? "Prefilled from course schedule" : undefined}
            />
            {withDuration && (
              <TextField
                control={control}
                name="duration"
                label="Duration (minutes)"
                type="number"
                min={15}
              />
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className={cn(BTN_LIP.outline, BTN_LIP.lg)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={form.formState.isSubmitting}
                className={cn(BTN_LIP.default, BTN_LIP.lg)}
              >
                {submitLabel}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function ManageSessions() {
  const { courseId = "" } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [studentCount, setStudentCount] = useState(0);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<Session | null>(null);
  const [creating, setCreating] = useState<SessionValues | null>(null);

  useEffect(() => {
    if (!courseId || !user) return;
    let live = true;

    // a brand new course gets its first sessions laid out from the schedule
    const generate = async (c: Course) => {
      const [h, m] = (c.session_time ?? "").split(":");
      const end = c.has_end_date && c.end_date ? new Date(c.end_date) : null;
      const max = end ? 1000 : 5;
      const made: Session[] = [];
      const day = new Date(c.start_date ?? "");
      for (let scanned = 0; made.length < max && scanned < 730 && (!end || day <= end); scanned++) {
        if (c.selected_days?.includes(DAY_NAMES[day.getDay()])) {
          const at = new Date(day);
          at.setHours(parseInt(h), parseInt(m), 0, 0);
          try {
            made.push(
              await createSession(
                courseId,
                {
                  title: `Session ${made.length + 1} Topics`,
                  description: "",
                  session_date: at.toISOString(),
                  duration: c.session_duration || 60,
                  meeting_link: c.meeting_link || "",
                  student_id: null,
                },
                user.id,
              ),
            );
          } catch (err) {
            console.error("Error creating session:", err);
          }
        }
        day.setDate(day.getDate() + 1);
      }
      return made.sort(byDate);
    };

    (async () => {
      try {
        const [c, found, enrollments]: [Course, Session[], { profiles?: unknown }[]] =
          await Promise.all([
            getCourseById(courseId),
            getCourseSessions(courseId, user.id),
            getCourseEnrollments(courseId, user.id),
          ]);
        if (!live) return;
        setCourse(c);
        const canGenerate = c.selected_days?.length && c.session_time && c.start_date;
        const list = !found?.length && canGenerate ? await generate(c) : found || [];
        if (!live) return;
        setSessions(list);
        setStudentCount(enrollments.filter((e) => e.profiles).length);
      } catch (err) {
        console.error("Error fetching course data:", err);
        if (live) setError("Failed to load course data");
      } finally {
        if (live) setLoading(false);
      }
    })();

    return () => {
      live = false;
    };
  }, [courseId, user]);

  if (loading) {
    return (
      <div className="flex flex-col gap-3">
        <p className="sr-only" role="status">
          Loading sessions...
        </p>
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !course || !user) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="text-lg text-(--danger)">{error || "Course not found"}</p>
        <Button
          className={cn(BTN_LIP.default, BTN_LIP.lg)}
          onClick={() => navigate("/instructor/dashboard")}
        >
          Back to Dashboard
        </Button>
      </div>
    );
  }

  const saveEdit = async (s: Session, v: SessionValues) => {
    try {
      const updates = {
        title: v.title,
        session_date: new Date(`${v.date}T${v.time}`).toISOString(),
        duration_minutes: parseInt(v.duration),
      };
      await updateSession(s.id, updates, user.id);
      setSessions((all) => all.map((x) => (x.id === s.id ? { ...x, ...updates } : x)));
      setEditing(null);
    } catch (err) {
      console.error("Error updating session:", err);
      toast.error("Failed to update session");
    }
  };

  const remove = async (id: string) => {
    if (
      !(await confirm({
        title: "Are you sure you want to delete this session?",
        description: "This action cannot be undone.",
        confirmLabel: "Delete",
        destructive: true,
      }))
    )
      return;
    try {
      await deleteSession(id, user.id);
      setSessions((all) => all.filter((s) => s.id !== id));
    } catch (err) {
      console.error("Error deleting session:", err);
      toast.error("Failed to delete session");
    }
  };

  const openCreate = () => {
    // prefill with the next course day after the last session
    const last = [...sessions].sort(byDate).at(-1);
    const from = last ? new Date(+new Date(last.session_date) + 86_400_000) : new Date();
    setCreating({
      title: "",
      date: nextCourseDay(course.selected_days ?? [], from),
      time: course.session_time || "",
      duration: "60",
    });
  };

  const create = async (v: SessionValues) => {
    try {
      const made = await createSession(
        courseId,
        {
          title: v.title || "Session",
          description: "",
          session_date: new Date(`${v.date}T${v.time}`).toISOString(),
          duration_minutes: course.session_duration || 60,
          student_id: null,
        },
        user.id,
      );
      setSessions((all) => [...all, made].sort(byDate));
      setCreating(null);
    } catch (err) {
      console.error("Error creating session:", err);
      toast.error((err as Error).message || "Failed to create session");
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4 max-md:flex-col max-md:items-start">
        <h2>Group Sessions Schedule</h2>
        <Button className={cn(BTN_LIP.default, BTN_LIP.lg)} onClick={openCreate}>
          + Create Single Session
        </Button>
      </div>

      {sessions.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No sessions yet</EmptyTitle>
            <EmptyDescription>Create a session to get started.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Topic</TableHead>
              <TableHead>Students</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sessions.map((s) => {
              const at = new Date(s.session_date);
              const ready = !!s.title?.trim();
              return (
                <TableRow key={s.id}>
                  <TableCell className="whitespace-nowrap">
                    <div className="font-extrabold text-(--ink)">{format(at, "EEE, MMM d")}</div>
                    <div className="text-(--muted-ink)">{format(at, "h:mm a")}</div>
                  </TableCell>
                  <TableCell className="max-w-[24rem] whitespace-normal">
                    {ready ? (
                      s.title
                    ) : (
                      <span className="text-(--muted-ink) italic">No topic set yet</span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{studentCount} students</TableCell>
                  <TableCell>
                    <Badge variant={ready ? "secondary" : "outline"}>
                      {ready ? (
                        <CheckCircle aria-hidden="true" weight="duotone" />
                      ) : (
                        <Warning aria-hidden="true" weight="duotone" />
                      )}
                      {ready ? "Ready" : "Pending"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      {course.meeting_link && (
                        <Button asChild size="sm" className={cn(BTN_LIP.default, BTN_LIP.sm)}>
                          <a href={course.meeting_link} target="_blank" rel="noopener noreferrer">
                            Join Meeting
                          </a>
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        className={cn(BTN_LIP.outline, BTN_LIP.sm)}
                        onClick={() => setEditing(s)}
                      >
                        {ready ? "Edit" : "Set Details"}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className={cn(BTN_LIP.outline, BTN_LIP.sm, "text-(--danger)")}
                        onClick={() => remove(s.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}

      {creating && (
        <SessionDialog
          title="Create New Session"
          description="This session will be visible to all enrolled students. Meeting link will use the course default."
          submitLabel="Create Session"
          placeholder="e.g., Review scales and introduce new piece"
          prefilled
          initial={creating}
          minDate={isoDay(new Date())}
          onClose={() => setCreating(null)}
          onSubmit={create}
        />
      )}

      {editing && (
        <SessionDialog
          title="Edit session"
          submitLabel="Save"
          placeholder="Enter session topic..."
          withDuration
          initial={{
            title: editing.title || "",
            date: isoDay(new Date(editing.session_date)),
            time: new Date(editing.session_date).toTimeString().slice(0, 5),
            duration: String(editing.duration_minutes || 60),
          }}
          onClose={() => setEditing(null)}
          onSubmit={(v) => saveEdit(editing, v)}
        />
      )}
    </div>
  );
}
