import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import {
  useAdminBanner,
  useAdminEnrollments,
  useSendBulkEmail,
  useUpdateEnrollmentStatus,
} from "@/apis/admin";
import { ErrorBanner, PageHeader, SuccessBanner } from "@/components/admin/AdminUI";
import { DataTable } from "@/components/ui/data-table";
import { bulkEmailSchema, type BulkEmailValues } from "@/schema/admin";

import { columns } from "./columns";
import { EmailByCourse } from "./components/email-by-course";
import { EmailDialog } from "./components/email-dialog";
import { StatusDialog } from "./components/status-dialog";
import type { Enrollment } from "./types";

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
        <EmailByCourse
          courses={courses}
          count={(title) => inCourse(title).length}
          onPick={(title) => {
            setEmailCourse(title);
            setError("");
          }}
        />
      )}

      <DataTable
        columns={columns}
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
        <StatusDialog
          enrollment={changing}
          status={newStatus}
          onStatusChange={setNewStatus}
          busy={updating}
          onClose={() => setChanging(null)}
          onSubmit={confirmStatus}
        />
      )}

      {emailCourse !== null && (
        <EmailDialog
          form={emailForm}
          course={emailCourse}
          recipients={inCourse(emailCourse).filter((e) => e.student_email).length}
          busy={sending}
          onClose={() => setEmailCourse(null)}
          onSubmit={sendEmail}
        />
      )}
    </div>
  );
}
