import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Mail } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";

import {
  useAdminBanner,
  useAdminEnrollments,
  useSendBulkEmail,
  useUpdateEnrollmentStatus,
} from "@/apis/admin";
import { ADMIN_CARD, ErrorBanner, PageHeader, SuccessBanner } from "@/components/admin/AdminUI";
import DataTable, { type Column, type Row } from "@/components/admin/DataTable";
import { FormDialog } from "@/components/common/FormDialog";
import { StatusBadge, type Tone } from "@/components/common/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { bulkEmailSchema, type BulkEmailValues } from "@/schema/admin";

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

const TONE: Record<string, Tone> = {
  active: "good",
  completed: "good",
  dropped: "bad",
  pending: "neutral",
};

function Tags({ items, className }: { items?: string[]; className: string }) {
  if (!items?.length) return <span className="text-muted-foreground">-</span>;
  return (
    <div className="flex max-w-48 flex-wrap gap-1">
      {items.slice(0, 2).map((t, i) => (
        <Badge key={i} className={className}>
          {t}
        </Badge>
      ))}
      {items.length > 2 && <Badge variant="outline">+{items.length - 2}</Badge>}
    </div>
  );
}

const COLUMNS: Column<Enrollment>[] = [
  {
    key: "student_name",
    label: "Student",
    render: (v, row) => (
      <div className="flex flex-col gap-1">
        <span className="font-semibold text-foreground">{v}</span>
        <span className="text-sm text-muted-foreground">{row.student_email}</span>
      </div>
    ),
  },
  { key: "course_title", label: "Course" },
  { key: "instructor_name", label: "Instructor" },
  { key: "status", label: "Status", render: (v) => <StatusBadge tone={TONE[v]}>{v}</StatusBadge> },
  {
    key: "neurodiversity_profile",
    label: "Neurodiversity",
    render: (v) => <Tags items={v} className="bg-primary text-primary-foreground" />,
  },
  {
    key: "interests",
    label: "Interests",
    render: (v) => <Tags items={v} className="bg-secondary text-secondary-foreground" />,
  },
  {
    key: "created_at",
    label: "Enrolled",
    render: (v) =>
      new Date(v).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }),
  },
];

const INFO =
  "rounded-xl border border-border bg-muted p-4 leading-relaxed break-words text-foreground";

export default function AdminEnrollments() {
  const { data, isPending, error: loadError } = useAdminEnrollments();
  const updateStatus = useUpdateEnrollmentStatus();
  const bulkEmail = useSendBulkEmail();
  const { error, success, setError, flash, dismiss } = useAdminBanner(
    loadError,
    "Failed to load enrollments",
  );
  const [emailCourse, setEmailCourse] = useState<string | null>(null);
  const emailForm = useForm<BulkEmailValues>({
    resolver: zodResolver(bulkEmailSchema),
    defaultValues: { subject: "", message: "" },
  });
  const [subject, message] = useWatch({ control: emailForm.control, name: ["subject", "message"] });
  const [changing, setChanging] = useState<Enrollment | null>(null);
  const [newStatus, setNewStatus] = useState("");
  const enrollments = (data ?? []) as Enrollment[];
  const sending = bulkEmail.isPending;
  const updating = updateStatus.isPending;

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

  const sendEmail = async ({ subject, message }: BulkEmailValues) => {
    setError("");
    try {
      const courseId = inCourse(emailCourse)[0]?.course_id;
      if (!courseId) {
        setError("No valid email addresses found for students in this course");
        return;
      }
      // the function looks up who's actively enrolled
      const result = (await bulkEmail.mutateAsync({ courseId, subject, message })) as {
        emailsSent?: number;
      };
      if (!result.emailsSent) {
        setError("No valid email addresses found for students in this course");
        return;
      }
      flash(`Successfully sent email to ${result.emailsSent} students!`);
      emailForm.reset();
      setTimeout(() => setEmailCourse(null), 1500);
    } catch {
      setError("Failed to send emails. Please try again.");
    }
  };

  const confirmStatus = async () => {
    if (!changing || !newStatus) return;
    if (newStatus === changing.status) return setChanging(null);
    setError("");
    try {
      await updateStatus.mutateAsync({ id: changing.id, status: newStatus });
      setChanging(null);
      flash(`Enrollment status updated to "${newStatus}" successfully!`);
    } catch {
      setError("Failed to update enrollment status. Please try again.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-page">
      <PageHeader
        title="Course enrollments"
        subtitle="View students enrolled in each course and their neurodiversity needs"
      />

      {success && <SuccessBanner>{success}</SuccessBanner>}
      {error && <ErrorBanner message={error} onDismiss={dismiss} />}

      {courses.length > 0 && (
        <div className={cn(ADMIN_CARD, "mb-6 p-4 sm:p-6")}>
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-foreground">
            <Mail aria-hidden="true" className="size-5" />
            Email students by course
          </h2>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            {courses.map((title) => {
              const n = inCourse(title).length;
              return (
                <Button
                  key={title}
                  type="button"
                  onClick={() => {
                    setEmailCourse(title);
                    setError("");
                  }}
                  variant="outline"
                  className="h-auto min-w-44 flex-col items-start py-3 text-left whitespace-normal max-sm:w-full"
                >
                  <span className="font-semibold break-words">{title}</span>
                  <span className="text-xs text-muted-foreground">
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
          setError("");
        }}
        loading={isPending}
        filters={filters}
        exportFilename="enrollments"
      />

      {changing && (
        <FormDialog
          title="Change enrollment status"
          busy={updating}
          busyLabel="Updating..."
          submitLabel="Update status"
          submitDisabled={newStatus === changing.status}
          onClose={() => setChanging(null)}
          onSubmit={confirmStatus}
        >
          <div className={INFO}>
            <strong>Student:</strong> {changing.student_name}
            <br />
            <strong>Course:</strong> {changing.course_title}
            <br />
            <strong>Current status:</strong>{" "}
            <StatusBadge tone={TONE[changing.status ?? ""]}>{changing.status}</StatusBadge>
          </div>

          <RadioGroup
            value={newStatus}
            onValueChange={setNewStatus}
            disabled={updating}
            aria-label="New status"
            className="gap-3"
          >
            {(Object.keys(STATUSES) as Status[]).map((s) => (
              <Label
                key={s}
                htmlFor={`status-${s}`}
                className={cn(
                  "flex cursor-pointer flex-wrap items-center gap-3 rounded-lg border-2 px-4 py-3 transition-colors",
                  newStatus === s
                    ? "border-primary bg-primary/10"
                    : "border-border bg-card hover:border-primary/50",
                )}
              >
                <RadioGroupItem id={`status-${s}`} value={s} />
                <StatusBadge tone={TONE[s]}>{s}</StatusBadge>
                <span className="min-w-0 text-sm font-normal text-muted-foreground">
                  {STATUSES[s]}
                </span>
              </Label>
            ))}
          </RadioGroup>
        </FormDialog>
      )}

      {emailCourse !== null && (
        <Form {...emailForm}>
          <FormDialog
            title="Email all students"
            busy={sending}
            busyLabel="Sending..."
            submitLabel="Send email"
            submitDisabled={!subject.trim() || !message.trim()}
            onClose={() => setEmailCourse(null)}
            onSubmit={emailForm.handleSubmit(sendEmail)}
          >
            <div className={INFO}>
              <strong>Course:</strong> {emailCourse}
              <br />
              <strong>Recipients:</strong>{" "}
              {inCourse(emailCourse).filter((e) => e.student_email).length} students
            </div>
            <FormField
              control={emailForm.control}
              name="subject"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Subject</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Enter email subject" disabled={sending} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={emailForm.control}
              name="message"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Message</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Enter your message to students..."
                      rows={8}
                      disabled={sending}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </FormDialog>
        </Form>
      )}
    </div>
  );
}
