import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";

import BackButton from "@/components/BackButton";
import CourseTabs from "@/components/CourseTabs";
import HomeworkDetailsModal from "@/components/HomeworkDetailsModal";
import HomeworkSubmissionModal from "@/components/HomeworkSubmissionModal";
import InfoBanner from "@/components/InfoBanner";
import { useAuth } from "@/context/AuthContext";
import type { Homework, Submission } from "@/lib/homework";
import { BTN_PRIMARY, LOADING_GRID } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { getCourseById } from "@/services/courseService";
import { getCourseSessions } from "@/services/sessionService";
import { convertToLocalTime, formatTimeWithTimezone } from "@/utils/timezoneUtils";
import StudentChat from "./StudentChat";
import StudentHomework from "./StudentHomework";
import StudentResources from "./StudentResources";

type Course = {
  title: string;
  instructorName?: string;
  instructor_id?: string;
  course_type?: string | null;
  selected_days?: string[] | null;
  session_time?: string | null;
  timezone?: string | null;
  session_duration?: number | null;
  frequency?: string | null;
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
type Tab = "sessions" | "homework" | "resources" | "chat";

const TABS = [
  ["sessions", "📅 Sessions"],
  ["homework", "📝 Homework"],
  ["resources", "📚 Resources"],
  ["chat", "💬 Chat"],
] as const;
const PAGE = "mx-auto max-w-[1200px] p-8 max-md:p-4";
const H3 = "mb-4 text-[1.25rem] font-bold text-(--text-primary)";
const LABEL = "text-[0.875rem] leading-[1.6] font-medium text-(--text-secondary)";
const VALUE = "text-[1rem] font-semibold text-(--text-primary)";

const readList = (key: string): { id: string }[] => JSON.parse(localStorage.getItem(key) || "[]");

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className={LABEL}>{label}</span>
      <span className={VALUE}>{value}</span>
    </div>
  );
}

export default function StudentCourseView() {
  const { courseId = "" } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { user, activeStudent } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [badges, setBadges] = useState({ chat: 0, homework: 0, resources: 0 });
  const [submitting, setSubmitting] = useState<Homework | null>(null);
  const [viewing, setViewing] = useState<{ homework: Homework; submission: Submission } | null>(
    null,
  );
  const tab = (params.get("tab") || "sessions") as Tab;
  const uid = user?.id;

  useEffect(() => {
    if (!courseId || !uid) return;
    let live = true;
    (async () => {
      try {
        const [c, s] = await Promise.all([
          getCourseById(courseId),
          getCourseSessions(courseId, activeStudent?.id || uid),
        ]);
        if (!live) return;
        setCourse(c);
        setSessions(s || []);
      } catch (err) {
        console.error("Error fetching course:", err);
        if (live) setError("Failed to load course");
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, [courseId, uid, activeStudent]);

  // the old local-storage counters for new chat, homework and resources
  const checkNew = useCallback(() => {
    if (!uid) return;
    const chat: { senderRole: string; readBy: string[] }[] = JSON.parse(
      localStorage.getItem(`chat_${courseId}`) || "[]",
    );
    const unseen = (kind: string) => {
      const seen = readList(`viewed_${kind}_${courseId}_${uid}`) as unknown as string[];
      return readList(`${kind}_${courseId}`).filter((x) => !seen.includes(x.id)).length;
    };
    setBadges({
      chat: chat.filter((m) => m.senderRole === "instructor" && !m.readBy.includes(uid)).length,
      homework: unseen("homework"),
      resources: unseen("resources"),
    });
  }, [courseId, uid]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    checkNew();
    const id = setInterval(checkNew, 5000);
    return () => clearInterval(id);
  }, [checkNew, tab]);

  // homework items ask for these modals through window events
  useEffect(() => {
    const submit = (e: Event) => setSubmitting((e as CustomEvent).detail.homework);
    const view = (e: Event) => setViewing((e as CustomEvent).detail);
    window.addEventListener("openSubmissionModal", submit);
    window.addEventListener("viewSubmissionDetails", view);
    return () => {
      window.removeEventListener("openSubmissionModal", submit);
      window.removeEventListener("viewSubmissionDetails", view);
    };
  }, []);

  if (!user) return null;

  const openTab = (next: Tab) => {
    setParams({ tab: next });
    if (next === "sessions") return;
    setBadges((b) => ({ ...b, [next]: 0 }));
    if (next === "chat") {
      const chat: { readBy: string[] }[] = JSON.parse(
        localStorage.getItem(`chat_${courseId}`) || "[]",
      );
      if (chat.length)
        localStorage.setItem(
          `chat_${courseId}`,
          JSON.stringify(
            chat.map((m) => ({
              ...m,
              readBy: m.readBy.includes(user.id) ? m.readBy : [...m.readBy, user.id],
            })),
          ),
        );
    } else {
      const ids = readList(`${next}_${courseId}`).map((x) => x.id);
      localStorage.setItem(`viewed_${next}_${courseId}_${user.id}`, JSON.stringify(ids));
    }
  };

  const saveSubmission = (s: Submission) => {
    const key = `submissions_${courseId}_${user.id}`;
    localStorage.setItem(
      key,
      JSON.stringify({ ...JSON.parse(localStorage.getItem(key) || "{}"), [s.homeworkId]: s }),
    );
    setSubmitting(null);
    checkNew();
  };

  if (loading) {
    return (
      <div className={PAGE}>
        <div className={LOADING_GRID}>
          <p>Loading course...</p>
        </div>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className={PAGE}>
        <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 p-12 text-center text-[#ef4444]">
          <p className="text-[18px] text-[#dc2626]">{error || "Course not found"}</p>
          <button
            type="button"
            onClick={() => navigate("/my-courses")}
            className={cn(BTN_PRIMARY, "mt-4")}
          >
            ← Back to My Courses
          </button>
        </div>
      </div>
    );
  }

  const now = new Date();
  const done = sessions.filter((s) => new Date(s.session_date) < now).length;
  const percent = sessions.length ? Math.round((done / sessions.length) * 100) : 0;

  return (
    <div className={PAGE}>
      <div className="mb-8">
        <BackButton to="/my-courses" label="Back to My Courses" />
        <h1 className="mb-2 text-[2rem] font-bold text-(--text-primary)">{course.title}</h1>
        <p className="mt-2 text-[1rem] text-(--text-secondary)">with {course.instructorName}</p>
      </div>

      <CourseTabs tabs={TABS} active={tab} onChange={openTab} badges={badges} />

      <div className="min-h-[400px]">
        <div className="rounded-xl bg-white p-8 max-md:p-6 dark:bg-[#1f2937]">
          {tab === "sessions" && (
            <>
              <h2 className="mb-6 text-[1.75rem] font-bold text-(--text-primary)">Sessions</h2>

              {sessions.length > 0 && (
                <div className="mb-8 rounded-xl border-2 border-[#e5e7eb] bg-white p-6 dark:border-[#374151] dark:bg-[#111827]">
                  <div className="mb-3 flex items-center justify-between font-semibold text-[#1a1a1a] dark:text-[#f9fafb]">
                    <span className="text-[1rem] text-(--text-primary)">Course Progress</span>
                    <span className="text-[1.25rem] leading-[1.6] font-bold text-[#4f46e5]">
                      {percent}% Complete
                    </span>
                  </div>
                  <div className="mb-3 h-2 flex-1 overflow-hidden rounded bg-[#e5e7eb]">
                    <div
                      className="h-full rounded bg-linear-90 from-[#7c3aed] to-[#a78bfa] transition-[width] duration-300"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <div className="text-center text-[0.875rem] text-(--text-secondary)">
                    <span>
                      {done} of {sessions.length} sessions completed
                    </span>
                  </div>
                </div>
              )}

              {course.course_type === "group" && !!course.selected_days?.length && (
                <div className="mb-8 rounded-xl border-2 border-[#4f46e5] bg-[#f0f9ff] p-6 dark:bg-[rgba(79,70,229,0.12)]">
                  <h3 className={H3}>📅 Class Schedule</h3>
                  <div className="mb-4 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
                    <Detail label="Days:" value={course.selected_days.join(", ")} />
                    <Detail
                      label="Time:"
                      value={
                        course.session_time && course.timezone
                          ? formatTimeWithTimezone(
                              convertToLocalTime(course.session_time, course.timezone),
                            )
                          : course.session_time || "To be announced"
                      }
                    />
                    <Detail label="Duration:" value={`${course.session_duration} minutes`} />
                    <Detail label="Frequency:" value={course.frequency || "Weekly"} />
                  </div>
                  {course.start_date && (
                    <div className="flex items-center gap-2 border-t border-[#bfdbfe] pt-4">
                      <span className={LABEL}>Start Date:</span>
                      <span className={VALUE}>
                        {new Date(course.start_date).toLocaleDateString("en-US")}
                      </span>
                      {course.has_end_date && course.end_date && (
                        <>
                          <span className={cn(LABEL, "ml-8")}>End Date:</span>
                          <span className={VALUE}>
                            {new Date(course.end_date).toLocaleDateString("en-US")}
                          </span>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {course.course_type === "one-on-one" && (
                <div className="mb-8 rounded-xl border-2 border-[#4f46e5] bg-[#f0f9ff] p-6 dark:bg-[rgba(79,70,229,0.12)]">
                  <h3 className={H3}>📅 Class Schedule</h3>
                  <p className="m-0 text-[0.95rem] leading-[1.6] text-(--text-secondary)">
                    📝 Your class schedule will be arranged directly with your instructor after
                    enrollment. They will reach out to you to find times that work best for both of
                    you.
                  </p>
                </div>
              )}

              {sessions.length > 0 ? (
                <div className="mt-8">
                  <h3 className={H3}>All Sessions</h3>
                  {sessions.map((s) => {
                    const at = new Date(s.session_date);
                    const past = at < now;
                    return (
                      <div
                        key={s.id}
                        className={cn(
                          "mb-4 grid grid-cols-[auto_1fr_auto] items-center gap-6 rounded-xl border-2 border-[#e5e7eb] bg-white p-5 hover:border-(--primary-color) hover:shadow-[0_4px_6px_rgba(0,0,0,0.05)] max-md:grid-cols-[1fr] max-md:gap-4 dark:border-[#374151] dark:bg-[#111827]",
                          past && "bg-[#f9fafb] opacity-70",
                        )}
                      >
                        <div className="flex min-w-[120px] flex-col items-center justify-center gap-1 rounded-lg bg-[#f9fafb] p-3 dark:bg-[#1f2937]">
                          <div className="text-center text-[0.95rem] font-semibold text-(--text-primary)">
                            {at.toLocaleDateString("en-US", {
                              weekday: "short",
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </div>
                          <div className="mt-1 text-[0.875rem] text-(--text-secondary)">
                            {at.toLocaleTimeString("en-US", {
                              hour: "numeric",
                              minute: "2-digit",
                              hour12: true,
                            })}
                          </div>
                          <div className="mt-1 rounded-sm bg-[#f3f4f6] px-2 py-1 text-[0.75rem] text-(--text-secondary) dark:bg-[#374151]">
                            {s.duration_minutes} min
                          </div>
                        </div>
                        <div className="flex flex-col gap-2">
                          <div className="text-[1rem] font-semibold text-(--text-primary)">
                            {s.title || "Session"}
                          </div>
                          {course.meeting_link && (
                            <a
                              href={course.meeting_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex w-fit items-center gap-2 rounded-lg bg-(--primary-color) px-4 py-2 text-[0.875rem] leading-[1.6] font-medium text-white no-underline transition-all duration-200 hover:-translate-y-px hover:bg-[#5b21b6]"
                            >
                              🔗 Join Meeting
                            </a>
                          )}
                        </div>
                        <div className="flex items-center max-md:justify-start">
                          <span
                            className={cn(
                              "rounded-full px-3 py-1 text-[0.75rem] font-semibold capitalize",
                              past ? "bg-[#d1fae5] text-[#065f46]" : "bg-[#dbeafe] text-[#1e40af]",
                            )}
                          >
                            {past ? "✓ Completed" : "Upcoming"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <InfoBanner icon>
                  Your upcoming class sessions will appear here. Check back soon!
                </InfoBanner>
              )}
            </>
          )}

          {tab === "homework" && <StudentHomework />}
          {tab === "resources" && <StudentResources />}
          {tab === "chat" && <StudentChat courseId={courseId} course={course} />}
        </div>
      </div>

      {submitting && (
        <HomeworkSubmissionModal
          homework={submitting}
          onClose={() => setSubmitting(null)}
          onSubmit={saveSubmission}
        />
      )}
      {viewing && (
        <HomeworkDetailsModal
          homework={viewing.homework}
          submission={viewing.submission}
          onClose={() => setViewing(null)}
        />
      )}
    </div>
  );
}
