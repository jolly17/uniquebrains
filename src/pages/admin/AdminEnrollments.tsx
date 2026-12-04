import { useEffect, useState } from "react";

import { ErrorBanner, SuccessBanner } from "@/components/admin/AdminUI";
import DataTable, { type Column, type Row } from "@/components/admin/DataTable";
import Modal, { MODAL_BODY, ModalFooter, ModalHeader } from "@/components/Modal";
import {
  BTN_PRIMARY,
  BTN_PRIMARY_OFF,
  BTN_SECONDARY,
  FIELD,
  FORM_GROUP,
  FORM_LABEL,
} from "@/lib/styles";
import { cn } from "@/lib/utils";
import {
  fetchCourseEnrollments,
  sendBulkEmailToStudents,
  updateEnrollmentStatus,
} from "@/services/adminService";

type Enrollment = Row & {
  id: string;
  course_id?: string;
  course_title?: string;
  student_name?: string;
  student_email?: string;
  status?: string;
};

const STATUSES = {
  active: "Student is actively enrolled",
  completed: "Student has completed the course",
  dropped: "Student has dropped the course",
  pending: "Enrollment is pending approval",
} as const;
type Status = keyof typeof STATUSES;

// completed rendered green too, another page's badge colours won
const BADGE_TONE: Record<string, string> = {
  active: "bg-[#d1fae5] text-[#065f46]",
  completed: "bg-[#d1fae5] text-[#065f46]",
  dropped: "bg-[#fee2e2] text-[#991b1b]",
  pending: "bg-[#fef3c7] text-[#92400e]",
};
const badge = (s?: string) =>
  cn(
    "inline-block rounded-full px-3 py-1 text-[0.75rem] font-semibold capitalize",
    BADGE_TONE[s ?? ""],
  );

const TAG = "rounded-sm px-2 py-[0.2rem] text-[0.7rem] font-medium whitespace-nowrap";
// the analytics empty-chart box leaked onto this dash
const NO_DATA =
  "flex h-[250px] items-center justify-center rounded-lg bg-[#f9fafb] p-12 text-center text-[#9ca3af] italic dark:bg-[#111827]";

function Tags({ items, tone }: { items?: string[]; tone: string }) {
  return (
    <div className="flex max-w-[200px] flex-wrap gap-1 max-desk:max-w-[150px]">
      {items?.length ? (
        items.slice(0, 2).map((t, i) => (
          <span key={i} className={cn(TAG, tone)}>
            {t}
          </span>
        ))
      ) : (
        <span className={NO_DATA}>-</span>
      )}
      {items && items.length > 2 && (
        <span
          className={cn(TAG, "bg-[#f3f4f6] text-[#6b7280] dark:bg-[#374151] dark:text-[#9ca3af]")}
        >
          +{items.length - 2}
        </span>
      )}
    </div>
  );
}

const COLUMNS: Column<Enrollment>[] = [
  {
    key: "student_name",
    label: "Student",
    render: (v, row) => (
      <div className="flex flex-col gap-1">
        <span className="mb-2 text-[18px] font-semibold text-[light-dark(#1f2937,#f9fafb)]">
          {v}
        </span>
        <span className="text-[0.85rem] text-[#6b7280]">{row.student_email}</span>
      </div>
    ),
  },
  { key: "course_title", label: "Course" },
  { key: "instructor_name", label: "Instructor" },
  { key: "status", label: "Status", render: (v) => <span className={badge(v)}>{v}</span> },
  {
    key: "neurodiversity_profile",
    label: "Neurodiversity",
    render: (v) => <Tags items={v} tone="bg-[#4f46e5] text-white" />,
  },
  {
    key: "interests",
    label: "Interests",
    render: (v) => <Tags items={v} tone="bg-[#e0e7ff] text-[#4338ca]" />,
  },
  {
    key: "created_at",
    label: "Enrolled",
    render: (v) =>
      new Date(v).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }),
  },
];

const INFO =
  "mb-6 rounded-lg border border-[#bfdbfe] bg-[#eff6ff] p-4 text-[0.95rem] leading-[1.6] text-[#1e40af] dark:bg-[rgba(59,130,246,0.12)] dark:text-[#93c5fd]";
const INPUT = cn(FIELD, "px-4 py-3 text-[15px]");
const CLOSE = "rounded-md hover:bg-[#f3f4f6] hover:text-(--text-secondary)";
const GROUP = cn(FORM_GROUP, "last:mb-0");

export default function AdminEnrollments() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [emailCourse, setEmailCourse] = useState<string | null>(null);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [changing, setChanging] = useState<Enrollment | null>(null);
  const [newStatus, setNewStatus] = useState("");
  const [updating, setUpdating] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setEnrollments((await fetchCourseEnrollments()) as Enrollment[]);
      setError("");
    } catch {
      setError("Failed to load enrollments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, []);

  const flash = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(""), 3000);
  };

  const courses = [...new Set(enrollments.map((e) => e.course_title))].filter(Boolean) as string[];
  const inCourse = (title: string | null) => enrollments.filter((e) => e.course_title === title);

  const filters = [
    {
      key: "course_title",
      label: "Course",
      options: [
        ...new Map(
          enrollments
            .filter((e) => e.course_id && e.course_title)
            .map((e) => [e.course_id, e.course_title!]),
        ).values(),
      ].map((t) => ({ value: t, label: t })),
    },
    {
      key: "status",
      label: "Status",
      options: [...new Set(enrollments.map((e) => e.status).filter(Boolean) as string[])]
        .sort()
        .map((s) => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) })),
    },
  ];

  const sendEmail = async () => {
    if (!subject.trim() || !message.trim())
      return setError("Please fill in both subject and message");
    setSending(true);
    setError("");
    try {
      const rows = inCourse(emailCourse);
      const emails = rows
        .map((e) => e.student_email)
        .filter((m): m is string => Boolean(m?.trim()));
      if (!emails.length) {
        setError("No valid email addresses found for students in this course");
        return;
      }
      const result = (await sendBulkEmailToStudents({
        subject,
        message,
        courseTitle: emailCourse ?? "",
        courseId: rows[0]?.course_id || "",
        recipientEmails: emails,
        senderName: "UniqueBrains Admin",
      })) as { emailsSent?: number };
      flash(`Successfully sent email to ${result.emailsSent || emails.length} students!`);
      setSubject("");
      setMessage("");
      setTimeout(() => setEmailCourse(null), 1500);
    } catch {
      setError("Failed to send emails. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const confirmStatus = async () => {
    if (!changing || !newStatus) return;
    if (newStatus === changing.status) return setChanging(null);
    setUpdating(true);
    setError("");
    try {
      await updateEnrollmentStatus(changing.id, newStatus);
      await load();
      setChanging(null);
      flash(`Enrollment status updated to "${newStatus}" successfully!`);
    } catch {
      setError("Failed to update enrollment status. Please try again.");
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1600px] p-8 max-md:p-4">
      <div className="mb-8">
        {/* the old site header's .header-content box leaked onto this one */}
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-1 px-8 py-4 max-md:px-4 max-md:py-3">
          <h1 className="m-0 mb-2 text-[2rem] text-[light-dark(#1a1a1a,#f9fafb)]">
            Course Enrollments
          </h1>
          <p className="m-0 text-[1rem] text-[light-dark(#666,#9ca3af)]">
            View students enrolled in each course and their neurodiversity needs
          </p>
        </div>
      </div>

      {success && <SuccessBanner className="rounded-md p-4">{success}</SuccessBanner>}
      {error && <ErrorBanner message={error} onDismiss={() => setError("")} />}

      {courses.length > 0 && (
        <div className="mb-6 rounded-xl border border-[#e5e7eb] bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.1)] max-md:p-4 dark:border-[#374151] dark:bg-[#111827]">
          <h3 className="m-0 mb-4 text-[1.1rem] font-semibold text-[light-dark(#1f2937,#f9fafb)]">
            📧 Email Students by Course
          </h3>
          <div className="flex flex-wrap gap-3 max-md:flex-col">
            {courses.map((title) => {
              const n = inCourse(title).length;
              return (
                <button
                  key={title}
                  type="button"
                  onClick={() => {
                    setEmailCourse(title);
                    setError("");
                  }}
                  className="flex min-w-[180px] cursor-pointer flex-col items-start rounded-lg border-none bg-transparent bg-linear-135 from-[#4f46e5] to-[#6366f1] px-5 py-3 text-white transition-all duration-200 hover:-translate-y-px hover:from-[#4338ca] hover:to-[#4f46e5] hover:shadow-[0_4px_12px_rgba(79,70,229,0.3)] max-md:w-full max-md:min-w-0"
                >
                  <span className="mb-1 text-[0.95rem] font-semibold">{title}</span>
                  <span className="text-[0.8rem] opacity-90">
                    {n} student{n !== 1 ? "s" : ""}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <DataTable
        columns={COLUMNS}
        data={enrollments}
        onEdit={(e) => {
          setChanging(e);
          setNewStatus(e.status || "active");
          setError("");
        }}
        loading={loading}
        filters={filters}
        exportFilename="enrollments"
      />

      {changing && (
        <Modal
          onClose={() => !updating && setChanging(null)}
          className="shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1)]"
        >
          <ModalHeader
            title="Change Enrollment Status"
            onClose={() => setChanging(null)}
            disabled={updating}
            closeClassName={CLOSE}
          />
          <div className={MODAL_BODY}>
            <div className={INFO}>
              <strong>Student:</strong> {changing.student_name}
              <br />
              <strong>Course:</strong> {changing.course_title}
              <br />
              <strong>Current Status:</strong>{" "}
              <span className={badge(changing.status)}>{changing.status}</span>
            </div>

            <div className={GROUP}>
              <label htmlFor="enrollment-status" className={FORM_LABEL}>
                New Status
              </label>
              <div className="mt-2 flex flex-col gap-3">
                {(Object.keys(STATUSES) as Status[]).map((s) => {
                  const on = newStatus === s;
                  return (
                    <label
                      key={s}
                      className={cn(
                        FORM_LABEL,
                        "cursor-pointer rounded-lg border-2 px-4 py-3.5 transition-all duration-200",
                        on
                          ? "border-[#4f46e5] bg-[#eef2ff] dark:bg-[#312e81]"
                          : "border-[#e5e7eb] bg-white hover:border-[#c7d2fe] hover:bg-[#f5f3ff] dark:border-[#374151] dark:bg-[#1f2937]",
                      )}
                    >
                      <input
                        type="radio"
                        name="enrollment-status"
                        value={s}
                        checked={on}
                        onChange={(e) => setNewStatus(e.target.value)}
                        disabled={updating}
                        className="hidden"
                      />
                      <span className={cn(badge(s), "shrink-0")}>
                        {s.charAt(0).toUpperCase() + s.slice(1)}
                      </span>
                      <span
                        className={cn("text-[0.85rem]", on ? "text-[#4338ca]" : "text-[#6b7280]")}
                      >
                        {STATUSES[s]}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
          <ModalFooter>
            <button
              type="button"
              className={BTN_SECONDARY}
              onClick={() => setChanging(null)}
              disabled={updating}
            >
              Cancel
            </button>
            <button
              type="button"
              className={cn(BTN_PRIMARY, BTN_PRIMARY_OFF)}
              onClick={confirmStatus}
              disabled={updating || newStatus === changing.status}
            >
              {updating ? "Updating..." : "Update Status"}
            </button>
          </ModalFooter>
        </Modal>
      )}

      {emailCourse !== null && (
        <Modal
          onClose={() => !sending && setEmailCourse(null)}
          className="shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1)]"
        >
          <ModalHeader
            title="📧 Email All Students"
            onClose={() => setEmailCourse(null)}
            disabled={sending}
            closeClassName={CLOSE}
          />
          <div className={MODAL_BODY}>
            <div className={INFO}>
              <strong>Course:</strong> {emailCourse}
              <br />
              <strong>Recipients:</strong>{" "}
              {inCourse(emailCourse).filter((e) => e.student_email).length} students
            </div>
            <div className={GROUP}>
              <label htmlFor="email-subject" className={FORM_LABEL}>
                Subject
              </label>
              <input
                id="email-subject"
                type="text"
                className={INPUT}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Enter email subject"
                disabled={sending}
              />
            </div>
            <div className={GROUP}>
              <label htmlFor="email-message" className={FORM_LABEL}>
                Message
              </label>
              <textarea
                id="email-message"
                className={cn(INPUT, "min-h-[200px]")}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Enter your message to students..."
                rows={8}
                disabled={sending}
              />
            </div>
          </div>
          <ModalFooter>
            <button
              type="button"
              className={BTN_SECONDARY}
              onClick={() => setEmailCourse(null)}
              disabled={sending}
            >
              Cancel
            </button>
            <button
              type="button"
              className={cn(BTN_PRIMARY, BTN_PRIMARY_OFF)}
              onClick={sendEmail}
              disabled={sending || !subject.trim() || !message.trim()}
            >
              {sending ? "Sending..." : "Send Email"}
            </button>
          </ModalFooter>
        </Modal>
      )}
    </div>
  );
}
