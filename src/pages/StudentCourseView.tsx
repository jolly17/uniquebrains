import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";

import BackButton from "@/components/BackButton";
import CourseTabs from "@/components/CourseTabs";
import HomeworkDetailsModal from "@/components/HomeworkDetailsModal";
import HomeworkSubmissionModal from "@/components/HomeworkSubmissionModal";
import InfoBanner from "@/components/InfoBanner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import type { Homework, Submission } from "@/lib/homework";
import { BTN_LIP, SHEET } from "@/lib/styles";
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
  ["sessions", "Sessions"],
  ["homework", "Homework"],
  ["resources", "Resources"],
  ["chat", "Chat"],
] as const;
const H3 = "mb-4 text-xl text-(--ink)";
const LABEL = "text-[0.9375rem] font-semibold text-(--muted-ink)";
const VALUE = "text-base font-bold text-(--ink)";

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
      <div className="flex flex-col gap-6">
        <p role="status" className="sr-only">
          Loading course...
        </p>
        <Skeleton className="h-16 w-80" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="m-0 text-lg text-(--danger)">{error || "Course not found"}</p>
        <Button size="lg" className={BTN_LIP.default} onClick={() => navigate("/my-courses")}>
          Back to My Courses
        </Button>
      </div>
    );
  }

  const now = new Date();
  const done = sessions.filter((s) => new Date(s.session_date) < now).length;
  const percent = sessions.length ? Math.round((done / sessions.length) * 100) : 0;

  return (
    <div>
      <div className="mb-8 flex flex-col gap-2">
        <BackButton to="/my-courses" label="Back to My Courses" />
        <h1 className="text-[2rem] text-(--ink)">{course.title}</h1>
        <p className="m-0 text-base text-(--muted-ink)">with {course.instructorName}</p>
      </div>

      <CourseTabs tabs={TABS} active={tab} onChange={openTab} badges={badges} />

      <div className="min-h-[400px]">
        <div className="flex flex-col gap-10">
          {tab === "sessions" && (
            <>
              <h2 className="text-[1.75rem] text-(--ink)">Sessions</h2>
              {sessions.length > 0 && (
                <section className="flex max-w-xl flex-col gap-3">
                  <div className="flex items-baseline justify-between">
                    <h2 className="text-xl text-(--ink)">Course Progress</h2>
                    <span className="text-base font-bold text-(--sec)">{percent}% Complete</span>
                  </div>
                  <Progress value={percent} className="h-2" />
                  <p className="m-0 text-base text-(--muted-ink)">
                    {done} of {sessions.length} sessions completed
                  </p>
                </section>
              )}

              {course.course_type === "group" && !!course.selected_days?.length && (
                <section>
                  <h2 className={H3}>Class Schedule</h2>
                  <div
                    className={cn(
                      SHEET,
                      "grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-6 p-6",
                    )}
                  >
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
                    {course.start_date && (
                      <Detail
                        label="Start Date:"
                        value={new Date(course.start_date).toLocaleDateString("en-US")}
                      />
                    )}
                    {course.has_end_date && course.end_date && (
                      <Detail
                        label="End Date:"
                        value={new Date(course.end_date).toLocaleDateString("en-US")}
                      />
                    )}
                  </div>
                </section>
              )}

              {course.course_type === "one-on-one" && (
                <section>
                  <h2 className={H3}>Class Schedule</h2>
                  <p className="m-0 max-w-[70ch] text-base leading-relaxed text-(--ink)">
                    Your class schedule will be arranged directly with your instructor after
                    enrollment. They will reach out to you to find times that work best for both of
                    you.
                  </p>
                </section>
              )}

              {sessions.length > 0 ? (
                <section>
                  <h2 className={H3}>All Sessions</h2>
                  <div className="flex flex-col gap-4">
                    {sessions.map((s) => {
                      const at = new Date(s.session_date);
                      const past = at < now;
                      return (
                        <div
                          key={s.id}
                          className={cn(
                            SHEET,
                            "grid grid-cols-[auto_1fr_auto] items-center gap-6 p-5 max-md:grid-cols-1 max-md:gap-4",
                            past && "opacity-70",
                          )}
                        >
                          <div className="flex min-w-[140px] flex-col items-center justify-center gap-1 rounded-xl bg-(--surface-2) p-3 text-center">
                            <div className="text-base font-bold text-(--ink)">
                              {at.toLocaleDateString("en-US", {
                                weekday: "short",
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })}
                            </div>
                            <div className="text-base text-(--muted-ink)">
                              {at.toLocaleTimeString("en-US", {
                                hour: "numeric",
                                minute: "2-digit",
                                hour12: true,
                              })}
                              {s.duration_minutes ? ` · ${s.duration_minutes} min` : ""}
                            </div>
                          </div>
                          <div className="flex flex-col items-start gap-2">
                            <div className="text-base font-bold text-(--ink)">
                              {s.title || "Session"}
                            </div>
                            {course.meeting_link && (
                              <Button asChild size="sm" className={cn(BTN_LIP.default, BTN_LIP.sm)}>
                                <a
                                  href={course.meeting_link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  Join Meeting
                                </a>
                              </Button>
                            )}
                          </div>
                          <span
                            className={cn(
                              "w-fit rounded-full border px-3 py-1 text-[0.9375rem] font-bold",
                              past
                                ? "border-(--line) bg-(--surface-2) text-(--muted-ink)"
                                : "border-(--sec) bg-(--sec-tint) text-(--sec)",
                            )}
                          >
                            {past ? "Completed" : "Upcoming"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>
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
