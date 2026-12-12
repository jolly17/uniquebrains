import { useState } from "react";

import { useAdminBanner, useAdminStudents, useUpdateStudent } from "@/apis/admin";
import { ErrorBanner, PageHeader, SuccessBanner } from "@/components/admin/AdminUI";
import { DataTable } from "@/components/ui/data-table";
import EditModal, { type Row } from "@/components/admin/EditModal";

import { columns } from "./columns";
import { FIELDS } from "./constants";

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
        columns={columns}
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
