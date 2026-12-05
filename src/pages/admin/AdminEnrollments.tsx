import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { PageHeader } from "@/components/admin/AdminUI";
import DataTable, { type Column, type Row } from "@/components/admin/DataTable";
import { Button } from "@/components/ui/button";
import { BTN_LIP, NOTE } from "@/lib/styles";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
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
  active: "bg-(--color-success-light) text-(--ink)",
  completed: "bg-(--color-success-light) text-(--ink)",
  dropped: "bg-(--color-danger-light) text-(--danger)",
  pending: "bg-(--color-warning-light) text-(--ink)",
};
const badge = (s?: string) =>
  cn(
    "inline-block rounded-full px-3 py-1 text-[0.75rem] font-semibold capitalize",
    BADGE_TONE[s ?? ""],
  );

const TAG = "rounded-md px-2 py-0.5 text-[0.8125rem] font-medium whitespace-nowrap";
const NO_DATA = "text-(--muted-ink)";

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
        <span className={cn(TAG, "bg-(--surface-2) text-(--muted-ink)")}>+{items.length - 2}</span>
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
        <span className="text-[1rem] font-semibold text-(--ink)">{v}</span>
        <span className="text-[0.875rem] text-(--muted-ink)">{row.student_email}</span>
      </div>
    ),
  },
  { key: "course_title", label: "Course" },
  { key: "instructor_name", label: "Instructor" },
  { key: "status", label: "Status", render: (v) => <span className={badge(v)}>{v}</span> },
  {
    key: "neurodiversity_profile",
    label: "Neurodiversity",
    render: (v) => <Tags items={v} tone="bg-(--brand) text-(--on-brand)" />,
  },
  {
    key: "interests",
    label: "Interests",
    render: (v) => <Tags items={v} tone="bg-(--brand-tint) text-(--brand-ink)" />,
  },
  {
    key: "created_at",
    label: "Enrolled",
    render: (v) =>
      new Date(v).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }),
  },
];

const INFO = `${NOTE} text-[0.9375rem] leading-normal`;

export default function AdminEnrollments() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [emailCourse, setEmailCourse] = useState<string | null>(null);
  const emailForm = useForm({ defaultValues: { subject: "", message: "" } });
  const [subject, message] = useWatch({ control: emailForm.control, name: ["subject", "message"] });
  const [sending, setSending] = useState(false);
  const [changing, setChanging] = useState<Enrollment | null>(null);
  const [newStatus, setNewStatus] = useState("");
  const [updating, setUpdating] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setEnrollments((await fetchCourseEnrollments()) as Enrollment[]);
    } catch {
      toast.error("Failed to load enrollments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, []);

  const flash = (msg: string) => {
    toast.success(msg);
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
      return toast.error("Please fill in both subject and message");
    setSending(true);
    try {
      const courseId = inCourse(emailCourse)[0]?.course_id;
      if (!courseId) {
        toast.error("No valid email addresses found for students in this course");
        return;
      }
      // the function looks up who's actively enrolled
      const result = (await sendBulkEmailToStudents({ courseId, subject, message })) as {
        emailsSent?: number;
      };
      if (!result.emailsSent) {
        toast.error("No valid email addresses found for students in this course");
        return;
      }
      flash(`Successfully sent email to ${result.emailsSent} students!`);
      emailForm.reset();
      setTimeout(() => setEmailCourse(null), 1500);
    } catch {
      toast.error("Failed to send emails. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const confirmStatus = async () => {
    if (!changing || !newStatus) return;
    if (newStatus === changing.status) return setChanging(null);
    setUpdating(true);
    try {
      await updateEnrollmentStatus(changing.id, newStatus);
      await load();
      setChanging(null);
      flash(`Enrollment status updated to "${newStatus}" successfully!`);
    } catch {
      toast.error("Failed to update enrollment status. Please try again.");
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Course Enrollments"
        subtitle="View students enrolled in each course and their neurodiversity needs"
      />

      {courses.length > 0 && (
        <div className="mb-6 flex flex-col gap-3">
          <h3 className="m-0 text-[1.125rem]">Email Students by Course</h3>
          <div className="flex flex-wrap items-center gap-2">
            {courses.map((title) => {
              const n = inCourse(title).length;
              return (
                <Button
                  className={cn(BTN_LIP.outline, BTN_LIP.sm)}
                  key={title}
                  variant="outline"
                  size="sm"
                  onClick={() => setEmailCourse(title)}
                >
                  {title}
                  <span className="text-(--muted-ink)">
                    {n} student{n !== 1 ? "s" : ""}
                  </span>
                </Button>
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
        }}
        loading={loading}
        filters={filters}
        exportFilename="enrollments"
      />

      <Dialog open={!!changing} onOpenChange={(o) => !o && !updating && setChanging(null)}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Change Enrollment Status</DialogTitle>
            <DialogDescription className="sr-only">Pick a new status.</DialogDescription>
          </DialogHeader>
          {changing && (
            <>
              <div className={INFO}>
                <strong>Student:</strong> {changing.student_name}
                <br />
                <strong>Course:</strong> {changing.course_title}
                <br />
                <strong>Current Status:</strong>{" "}
                <span className={badge(changing.status)}>{changing.status}</span>
              </div>
              <p
                id="new-status-label"
                className="m-0 -mb-2 text-[0.9375rem] font-semibold text-(--ink)"
              >
                New Status
              </p>
              <RadioGroup
                value={newStatus}
                onValueChange={setNewStatus}
                disabled={updating}
                className="gap-2"
                aria-labelledby="new-status-label"
              >
                {(Object.keys(STATUSES) as Status[]).map((s) => (
                  <Label
                    key={s}
                    htmlFor={`status-${s}`}
                    className={cn(
                      "cursor-pointer items-center gap-3 rounded-lg border px-3 py-2",
                      newStatus === s
                        ? "border-(--brand) bg-(--brand-tint)"
                        : "border-(--line) hover:bg-(--surface-2)",
                    )}
                  >
                    <RadioGroupItem value={s} id={`status-${s}`} />
                    <span className={cn(badge(s), "shrink-0")}>
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </span>
                    <span className="text-[0.9375rem] font-normal text-(--muted-ink)">
                      {STATUSES[s]}
                    </span>
                  </Label>
                ))}
              </RadioGroup>
              <DialogFooter className="gap-2">
                <Button
                  className={cn(BTN_LIP.outline, BTN_LIP.sm)}
                  variant="outline"
                  size="sm"
                  onClick={() => setChanging(null)}
                  disabled={updating}
                >
                  Cancel
                </Button>
                <Button
                  className={cn(BTN_LIP.default, BTN_LIP.sm)}
                  size="sm"
                  onClick={confirmStatus}
                  disabled={updating || newStatus === changing.status}
                >
                  {updating ? "Updating..." : "Update Status"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={emailCourse !== null}
        onOpenChange={(o) => !o && !sending && setEmailCourse(null)}
      >
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>Email All Students</DialogTitle>
            <DialogDescription className="sr-only">Send a message to the course.</DialogDescription>
          </DialogHeader>
          {emailCourse !== null && (
            <form onSubmit={emailForm.handleSubmit(sendEmail)} className="flex flex-col gap-4">
              <div className={INFO}>
                <strong>Course:</strong> {emailCourse}
                <br />
                <strong>Recipients:</strong>{" "}
                {inCourse(emailCourse).filter((e) => e.student_email).length} students
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="email-subject">Subject</Label>
                <Input
                  id="email-subject"
                  placeholder="Enter email subject"
                  disabled={sending}
                  {...emailForm.register("subject")}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="email-message">Message</Label>
                <Textarea
                  id="email-message"
                  rows={8}
                  placeholder="Enter your message to students..."
                  disabled={sending}
                  {...emailForm.register("message")}
                />
              </div>
              <DialogFooter className="gap-2">
                <Button
                  className={cn(BTN_LIP.outline, BTN_LIP.sm)}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEmailCourse(null)}
                  disabled={sending}
                >
                  Cancel
                </Button>
                <Button
                  className={cn(BTN_LIP.default, BTN_LIP.sm)}
                  type="submit"
                  size="sm"
                  disabled={sending || !subject.trim() || !message.trim()}
                >
                  {sending ? "Sending..." : "Send Email"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
