import { useState } from "react";

import {
  useAdminBanner,
  useAdminSessions,
  useDeleteAdminSession,
  useUpdateAdminSession,
} from "@/apis/admin";
import { ErrorBanner, PageHeader, SuccessBanner, WARNING_TEXT } from "@/components/admin/AdminUI";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { DataTable } from "@/components/ui/data-table";
import EditModal, { type Row } from "@/components/admin/EditModal";

import { columns } from "./columns";
import { FIELDS } from "./constants";

const options = (values: (string | undefined)[], label = (s: string) => s) =>
  [...new Set(values.filter(Boolean) as string[])]
    .sort()
    .map((v) => ({ value: v, label: label(v) }));

export default function AdminSessions() {
  const { data, isPending, error: loadError } = useAdminSessions();
  const update = useUpdateAdminSession();
  const remove = useDeleteAdminSession();
  const { error, success, setError, flash, dismiss } = useAdminBanner(
    loadError,
    "Failed to load sessions",
  );
  const [editing, setEditing] = useState<Row | null>(null);
  const [toDelete, setToDelete] = useState<Row | null>(null);
  const sessions: Row[] = data ?? [];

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
      await update.mutateAsync({
        id: editing.id,
        updates: {
          title: form.title,
          description: form.description,
          session_date: form.session_date,
          meeting_link: form.meeting_link,
          status: form.status,
        },
      });
      setEditing(null);
      flash("Session updated successfully!");
    } catch {
      setError("Failed to update session. Please try again.");
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await remove.mutateAsync(toDelete.id);
      setToDelete(null);
      flash("Session deleted successfully!");
    } catch {
      setError("Failed to delete session. Please try again.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-page">
      <PageHeader title="Sessions management" subtitle="View and manage all course sessions" />

      {success && <SuccessBanner>{success}</SuccessBanner>}
      {error && <ErrorBanner message={error} onDismiss={dismiss} />}

      <DataTable
        columns={columns}
        data={sessions}
        onEdit={setEditing}
        onDelete={setToDelete}
        loading={isPending}
        filters={filters}
        exportFilename="sessions"
      />

      {editing && (
        <EditModal
          isOpen
          onClose={() => setEditing(null)}
          onSave={save}
          title="Edit session"
          fields={FIELDS}
          initialData={editing}
        />
      )}

      {toDelete && (
        <ConfirmDialog
          title="Delete session?"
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
