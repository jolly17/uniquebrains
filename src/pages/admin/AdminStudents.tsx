import { useState } from "react";

import { useAdminBanner, useAdminStudents, useUpdateStudent } from "@/apis/admin";
import { ErrorBanner, PageHeader, SuccessBanner } from "@/components/admin/AdminUI";
import DataTable, { type Column, type Row } from "@/components/admin/DataTable";
import EditModal, { type Field } from "@/components/admin/EditModal";

const COLUMNS: Column[] = [
  { key: "first_name", label: "Name", render: (_, row) => `${row.first_name} ${row.last_name}` },
  { key: "email", label: "Email" },
  { key: "enrollments_count", label: "Enrollments" },
  {
    key: "created_at",
    label: "Joined",
    render: (v) =>
      v
        ? new Date(v).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
        : "-",
  },
];

const FIELDS: Field[] = [
  { key: "first_name", label: "First name", type: "text", required: true },
  { key: "last_name", label: "Last name", type: "text", required: true },
  { key: "email", label: "Email", type: "email", required: true, disabled: true },
];

export default function AdminStudents() {
  const { data, isPending, error: loadError } = useAdminStudents();
  const update = useUpdateStudent();
  const { error, success, setError, flash, dismiss } = useAdminBanner(
    loadError,
    "Failed to load students",
  );
  const [editing, setEditing] = useState<Row | null>(null);
  const students: Row[] = data ?? [];

  const save = async (form: Row) => {
    if (!editing) return;
    try {
      await update.mutateAsync({
        id: editing.id,
        updates: { first_name: form.first_name, last_name: form.last_name, email: form.email },
      });
      setEditing(null);
      flash("Student profile updated successfully!");
    } catch {
      setError("Failed to update student. Please try again.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-page">
      <PageHeader title="Students management" subtitle="Manage student accounts and profiles" />

      {success && <SuccessBanner>{success}</SuccessBanner>}
      {error && <ErrorBanner message={error} onDismiss={dismiss} />}

      <DataTable
        columns={COLUMNS}
        data={students}
        onEdit={setEditing}
        loading={isPending}
        exportFilename="students"
      />

      {editing && (
        <EditModal
          isOpen
          onClose={() => setEditing(null)}
          onSave={save}
          title="Edit student"
          fields={FIELDS}
          initialData={editing}
        />
      )}
    </div>
  );
}
