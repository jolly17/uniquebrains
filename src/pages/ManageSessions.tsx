import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { AUTH_INPUT } from "@/components/AuthShell";
import Modal, { MODAL_BODY, ModalFooter, ModalHeader } from "@/components/Modal";
import TimeInput from "@/components/TimeInput";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { BTN_PRIMARY, BTN_SECONDARY, BTN_SM, FORM_GROUP, FORM_LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";
import {
  createSession,
  createSessions,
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
const PAGE = "mx-auto max-w-[1200px] p-8 max-md:p-4";
const byDate = (a: Session, b: Session) => +new Date(a.session_date) - +new Date(b.session_date);
const isoDay = (d: Date) => d.toISOString().split("T")[0];

const TOPIC_INPUT =
  "rounded-lg border-2 border-(--primary-color) px-4 py-3 text-[1rem] font-[inherit] focus:border-[#4f46e5] focus:shadow-[0_0_0_3px_rgba(79,70,229,0.1)] focus:outline-none dark:bg-[#1f2937] dark:text-[#f9fafb]";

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
  const [course, setCourse] = useState<Course | null>(null);
  const [studentCount, setStudentCount] = useState(0);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [edit, setEdit] = useState({ title: "", date: "", time: "", duration: "60" });
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState({ date: "", time: "", topic: "" });

  useEffect(() => {
    if (!courseId || !user) return;
    let live = true;

    // a brand new course gets its first sessions laid out from the schedule
    const generate = async (c: Course) => {
      const [h, m] = (c.session_time ?? "").split(":");
      const end = c.has_end_date && c.end_date ? new Date(c.end_date) : null;
      const max = end ? 1000 : 5;
      const dates: Date[] = [];
      const day = new Date(c.start_date ?? "");
      for (
        let scanned = 0;
        dates.length < max && scanned < 730 && (!end || day <= end);
        scanned++
      ) {
        if (c.selected_days?.includes(DAY_NAMES[day.getDay()])) {
          const at = new Date(day);
          at.setHours(parseInt(h), parseInt(m), 0, 0);
          dates.push(at);
        }
        day.setDate(day.getDate() + 1);
      }
      if (!dates.length) return [];
      const made: Session[] = await createSessions(
        courseId,
        dates.map((at, i) => ({
          title: `Session ${i + 1} Topics`,
          description: "",
          session_date: at.toISOString(),
          duration: c.session_duration || 60,
          meeting_link: c.meeting_link || "",
          student_id: null,
        })),
        user.id,
      );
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
      <div className={PAGE}>
        <p role="status" className="sr-only">
          Loading sessions...
        </p>
        <div
          aria-hidden="true"
          className="rounded-xl border border-(--border-color) bg-white p-6 dark:bg-[#1f2937]"
        >
          <div className="mb-6 flex items-center justify-between max-md:flex-col max-md:items-start max-md:gap-4">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-11 w-52" />
          </div>
          <div className="flex flex-col gap-4">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="flex gap-6 rounded-lg border border-(--border-color) p-5 max-md:flex-col max-md:gap-4"
              >
                <Skeleton className="h-24 min-w-[120px] max-md:w-full" />
                <div className="flex flex-1 flex-col justify-center gap-2">
                  <Skeleton className="h-5 w-1/2" />
                  <Skeleton className="h-4 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !course || !user) {
    return (
      <div className={PAGE}>
        <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 p-12 text-center text-[#ef4444]">
          <p className="text-[18px] text-[#dc2626]">{error || "Course not found"}</p>
          <button
            type="button"
            onClick={() => navigate("/instructor/dashboard")}
            className={BTN_PRIMARY}
          >
            Back to Dashboard
          </button>
        </div>
      </div>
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

  const saveEdit = async (id: string) => {
    try {
      const updates = {
        title: edit.title,
        session_date: new Date(`${edit.date}T${edit.time}`).toISOString(),
        duration_minutes: parseInt(edit.duration),
      };
      await updateSession(id, updates, user.id);
      setSessions((all) => all.map((s) => (s.id === id ? { ...s, ...updates } : s)));
      setEditing(null);
    } catch (err) {
      console.error("Error updating session:", err);
      alert("Failed to update session");
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Are you sure you want to delete this session? This action cannot be undone."))
      return;
    try {
      await deleteSession(id, user.id);
      setSessions((all) => all.filter((s) => s.id !== id));
    } catch (err) {
      console.error("Error deleting session:", err);
      alert("Failed to delete session");
    }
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

  const create = async () => {
    if (!draft.date || !draft.time) return alert("Please fill in date and time");
    try {
      const made = await createSession(
        courseId,
        {
          title: draft.topic || "Session",
          description: "",
          session_date: new Date(`${draft.date}T${draft.time}`).toISOString(),
          duration_minutes: course.session_duration || 60,
          student_id: null,
        },
        user.id,
      );
      setSessions((all) => [...all, made].sort(byDate));
      setCreating(false);
    } catch (err) {
      console.error("Error creating session:", err);
      alert((err as Error).message || "Failed to create session");
    }
  };

  return (
    <div className={PAGE}>
      <div className="rounded-xl border border-(--border-color) bg-white p-6 dark:bg-[#1f2937]">
        <div className="mb-6 flex items-center justify-between max-md:flex-col max-md:items-start max-md:gap-4">
          <h2 className="mb-6 text-[1.5rem] font-bold text-(--text-primary)">
            Group Sessions Schedule
          </h2>
          <div className="flex items-center gap-3 max-md:w-full max-md:flex-col">
            <button type="button" onClick={openCreate} className={BTN_PRIMARY}>
              + Create Single Session
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          {sessions.map((s) => {
            const at = new Date(s.session_date);
            return (
              <div
                key={s.id}
                className="flex gap-6 rounded-lg border border-(--border-color) bg-white p-5 transition-shadow duration-200 hover:shadow-[0_2px_8px_rgba(0,0,0,0.08)] max-md:flex-col max-md:gap-4 dark:bg-[#1f2937]"
              >
                <div className="flex min-w-[120px] flex-col items-center justify-center gap-1 rounded-lg bg-[#f9fafb] p-3 max-md:w-full dark:bg-[#111827]">
                  <div className="text-center text-[0.95rem] font-semibold text-(--text-primary)">
                    {at.toLocaleDateString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })}
                  </div>
                  <div className="mt-1 text-[0.875rem] text-(--text-secondary)">
                    {at.toLocaleTimeString("en-US", {
                      hour: "numeric",
                      minute: "2-digit",
                      hour12: true,
                    })}
                  </div>
                  <div className="mt-2 text-[0.875rem] font-medium text-[#4f46e5]">
                    👥 {studentCount} students
                  </div>
                </div>

                <div className="flex flex-1 items-center">
                  {editing === s.id ? (
                    <div className="flex w-full flex-col gap-4">
                      <div className="flex w-full flex-col gap-3">
                        <input
                          type="text"
                          value={edit.title}
                          onChange={(e) => setEdit({ ...edit, title: e.target.value })}
                          placeholder="Enter session topic..."
                          autoFocus
                          className={TOPIC_INPUT}
                        />
                        <div className="grid grid-cols-[1fr_1fr_1fr] gap-2">
                          <input
                            type="date"
                            value={edit.date}
                            onChange={(e) => setEdit({ ...edit, date: e.target.value })}
                            className={TOPIC_INPUT}
                          />
                          <input
                            type="time"
                            value={edit.time}
                            onChange={(e) => setEdit({ ...edit, time: e.target.value })}
                            className={TOPIC_INPUT}
                          />
                          <input
                            type="number"
                            value={edit.duration}
                            onChange={(e) => setEdit({ ...edit, duration: e.target.value })}
                            placeholder="Duration (min)"
                            min="15"
                            step="15"
                            className={TOPIC_INPUT}
                          />
                        </div>
                      </div>
                      {/* stacked on desktop, side by side on phones, as the old css had it */}
                      <div className="flex flex-col gap-2 max-md:w-full max-md:flex-row">
                        <button
                          type="button"
                          onClick={() => saveEdit(s.id)}
                          className={cn(BTN_PRIMARY, BTN_SM, "max-md:flex-1")}
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing(null)}
                          className={cn(BTN_SECONDARY, BTN_SM, "max-md:flex-1")}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex w-full items-center gap-4 max-md:flex-col max-md:items-start">
                      <div className="flex flex-1 flex-col gap-2 max-md:w-full">
                        {s.title?.trim() ? (
                          <>
                            <div className="flex-1 text-[1rem] font-medium text-(--text-primary)">
                              {s.title}
                            </div>
                            <span className="rounded-md bg-[#d1fae5] px-3 py-1.5 text-[0.875rem] font-medium whitespace-nowrap text-[#065f46]">
                              ✓ Ready
                            </span>
                          </>
                        ) : (
                          <>
                            <div className="flex-1 text-[1rem] text-(--text-secondary) italic">
                              No topic set yet
                            </div>
                            <span className="rounded-md bg-[#fef3c7] px-3 py-1.5 text-[0.875rem] font-medium whitespace-nowrap text-[#92400e]">
                              ⚠ Pending
                            </span>
                          </>
                        )}
                      </div>
                      <div className="flex gap-2 max-md:w-full max-md:flex-col">
                        {course.meeting_link && (
                          <a
                            href={course.meeting_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={cn(BTN_PRIMARY, BTN_SM, "leading-[1.6]")}
                          >
                            Join Meeting
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => startEdit(s)}
                          className={cn(BTN_SECONDARY, BTN_SM)}
                        >
                          {s.title ? "Edit" : "Set Details"}
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(s.id)}
                          className={cn(BTN_SECONDARY, BTN_SM, "text-[#dc2626]")}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {creating && (
        <Modal onClose={() => setCreating(false)}>
          <ModalHeader title="Create New Session" onClose={() => setCreating(false)} />

          <div className={MODAL_BODY}>
            <div className="grid grid-cols-[1fr_1fr] gap-4 max-md:grid-cols-[1fr]">
              <div className={FORM_GROUP}>
                <label htmlFor="date" className={FORM_LABEL}>
                  Date *
                </label>
                <input
                  id="date"
                  type="date"
                  value={draft.date}
                  onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                  min={isoDay(new Date())}
                  className={cn(AUTH_INPUT, "bg-white")}
                />
                <p className="mt-2 text-[0.875rem] text-(--text-secondary)">
                  Prefilled based on course schedule
                </p>
              </div>
              <div className={FORM_GROUP}>
                <label htmlFor="time" className={FORM_LABEL}>
                  Time *
                </label>
                <TimeInput
                  name="time"
                  value={draft.time}
                  onChange={(e) => setDraft({ ...draft, time: e.target.value })}
                />
                <p className="mt-2 text-[0.875rem] text-(--text-secondary)">
                  Prefilled from course schedule
                </p>
              </div>
            </div>

            <div className={FORM_GROUP}>
              <label htmlFor="topic" className={FORM_LABEL}>
                Session Topic (Optional)
              </label>
              <input
                id="topic"
                type="text"
                value={draft.topic}
                onChange={(e) => setDraft({ ...draft, topic: e.target.value })}
                placeholder="e.g., Review scales and introduce new piece"
                className={cn(AUTH_INPUT, "bg-white")}
              />
            </div>

            <div className="mt-6 flex items-start gap-3 rounded-lg border-l-4 border-[#3b82f6] bg-[#dbeafe] px-5 py-4">
              <span className="shrink-0 text-[1.25rem]">ℹ️</span>
              <p className="m-0 text-[0.875rem] leading-[1.6] text-(--text-primary)">
                This session will be visible to all enrolled students. Meeting link will use the
                course default.
              </p>
            </div>
          </div>

          <ModalFooter>
            <button type="button" onClick={() => setCreating(false)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="button" onClick={create} className={BTN_PRIMARY}>
              Create Session
            </button>
          </ModalFooter>
        </Modal>
      )}
    </div>
  );
}
