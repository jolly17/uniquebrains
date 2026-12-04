import { useEffect, useState } from "react";

import {
  ConfirmDialog,
  ERROR_SCOPED,
  ErrorBanner,
  PageHeader,
  SuccessBanner,
  WARNING_TEXT,
} from "@/components/admin/AdminUI";
import DataTable, { type Column, type Row } from "@/components/admin/DataTable";
import EditModal, { type Field } from "@/components/admin/EditModal";
import { cn } from "@/lib/utils";
import { deleteSession, fetchAllSessions, updateSession } from "@/services/adminService";

const BADGE: Record<string, string> = {
  scheduled: "bg-[#dbeafe] text-[#1e40af]",
  in_progress: "bg-[#fef3c7] text-[#92400e]",
  completed: "bg-[#d1fae5] text-[#065f46]",
  cancelled: "bg-[#fee2e2] text-[#991b1b]",
};

const COLUMNS: Column[] = [
  { key: "title", label: "Title" },
  { key: "course_title", label: "Course" },
  {
    key: "session_date",
    label: "Date",
    render: (v) =>
      v
        ? new Date(v).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })
        : "-",
  },
  {
    key: "status",
    label: "Status",
    render: (v) => (
      <span
        className={cn(
          "inline-block rounded-full px-3 py-1 text-[0.75rem] font-semibold capitalize",
          BADGE[v || "scheduled"],
        )}
      >
        {v || "scheduled"}
      </span>
    ),
  },
  {
    key: "meeting_link",
    label: "Meeting Link",
    render: (v) =>
      v ? (
        <a
          href={v}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-[#4f46e5] no-underline transition-colors duration-200 hover:text-[#4338ca] hover:underline"
        >
          Join →
        </a>
      ) : (
        <span className="text-[0.875rem] text-[#9ca3af] italic">No link</span>
      ),
  },
];

const FIELDS: Field[] = [
  { key: "title", label: "Title", type: "text", required: true },
  { key: "description", label: "Description", type: "textarea" },
  { key: "session_date", label: "Date & Time", type: "datetime-local", required: true },
  { key: "meeting_link", label: "Meeting Link", type: "url" },
  {
    key: "status",
    label: "Status",
    type: "select",
    required: true,
    options: [
      { value: "scheduled", label: "Scheduled" },
      { value: "in_progress", label: "In Progress" },
      { value: "completed", label: "Completed" },
      { value: "cancelled", label: "Cancelled" },
    ],
  },
];

const options = (values: (string | undefined)[], label = (s: string) => s) =>
  [...new Set(values.filter(Boolean) as string[])]
    .sort()
    .map((v) => ({ value: v, label: label(v) }));

export default function AdminSessions() {
  const [sessions, setSessions] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editing, setEditing] = useState<Row | null>(null);
  const [toDelete, setToDelete] = useState<Row | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setSessions((await fetchAllSessions()) as Row[]);
      setError("");
    } catch {
      setError("Failed to load sessions");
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

  const filters = [
    { key: "course_title", label: "Course", options: options(sessions.map((s) => s.course_title)) },
    {
      key: "status",
      label: "Status",
      options: options(
        sessions.map((s) => s.status),
        (s) => s.charAt(0).toUpperCase() + s.slice(1),
      ),
    },
  ];

  const save = async (form: Row) => {
    if (!editing) return;
    try {
      await updateSession(editing.id, {
        title: form.title,
        description: form.description,
        session_date: form.session_date,
        meeting_link: form.meeting_link,
        status: form.status,
      });
      await load();
      setEditing(null);
      flash("Session updated successfully!");
    } catch {
      setError("Failed to update session. Please try again.");
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await deleteSession(toDelete.id);
      await load();
      setToDelete(null);
      flash("Session deleted successfully!");
    } catch {
      setError("Failed to delete session. Please try again.");
    }
  };

  return (
    <div className="p-8 max-md:p-4">
      <PageHeader title="Sessions Management" subtitle="View and manage all course sessions" />

      {/* a stray .success-icon rule pushed the tick up */}
      {success && <SuccessBanner className="rounded-md p-4 [&>span]:mb-4">{success}</SuccessBanner>}
      {error && (
        <ErrorBanner message={error} onDismiss={() => setError("")} className={ERROR_SCOPED} />
      )}

      <DataTable
        columns={COLUMNS}
        data={sessions}
        onEdit={setEditing}
        onDelete={setToDelete}
        loading={loading}
        filters={filters}
        exportFilename="sessions"
      />

      {editing && (
        <EditModal
          isOpen
          onClose={() => setEditing(null)}
          onSave={save}
          title="Edit Session"
          fields={FIELDS}
          initialData={editing}
        />
      )}

      {toDelete && (
        <ConfirmDialog
          title="Confirm Delete"
          busy={false}
          onCancel={() => setToDelete(null)}
          onConfirm={confirmDelete}
        >
          <p>Are you sure you want to delete the session "{toDelete.title}"?</p>
          <p className={WARNING_TEXT}>This action cannot be undone.</p>
        </ConfirmDialog>
      )}
    </div>
  );
}
