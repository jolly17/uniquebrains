import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog, PageHeader, WARNING_TEXT } from "@/components/admin/AdminUI";
import DataTable, { type Column, type Row } from "@/components/admin/DataTable";
import EditModal, { type Field } from "@/components/admin/EditModal";
import { cn } from "@/lib/utils";
import { deleteSession, fetchAllSessions, updateSession } from "@/services/adminService";

const BADGE: Record<string, string> = {
  scheduled: "bg-(--brand-tint) text-(--brand-ink)",
  in_progress: "bg-(--color-warning-light) text-(--ink)",
  completed: "bg-(--color-success-light) text-(--ink)",
  cancelled: "bg-(--color-danger-light) text-(--danger)",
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
          "inline-block rounded-full px-3 py-1 text-[0.8125rem] font-semibold capitalize",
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
          className="font-medium text-(--brand-ink) no-underline transition-colors duration-200 hover:text-(--brand-ink)"
        >
          Join →
        </a>
      ) : (
        <span className="text-[0.875rem] text-(--muted-ink) italic">No link</span>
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
  const [editing, setEditing] = useState<Row | null>(null);
  const [toDelete, setToDelete] = useState<Row | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setSessions((await fetchAllSessions()) as Row[]);
    } catch {
      toast.error("Failed to load sessions");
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
      toast.error("Failed to update session. Please try again.");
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
      toast.error("Failed to delete session. Please try again.");
    }
  };

  return (
    <div>
      <PageHeader title="Sessions Management" subtitle="View and manage all course sessions" />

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
