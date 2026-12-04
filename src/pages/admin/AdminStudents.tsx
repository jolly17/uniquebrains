import { useEffect, useState } from "react";

import { ERROR_SCOPED, ErrorBanner, PageHeader, SuccessBanner } from "@/components/admin/AdminUI";
import DataTable, { type Column, type Row } from "@/components/admin/DataTable";
import EditModal, { type Field } from "@/components/admin/EditModal";
import { fetchAllStudents, updateStudent } from "@/services/adminService";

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
  { key: "first_name", label: "First Name", type: "text", required: true },
  { key: "last_name", label: "Last Name", type: "text", required: true },
  { key: "email", label: "Email", type: "email", required: true, disabled: true },
];

export default function AdminStudents() {
  const [students, setStudents] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editing, setEditing] = useState<Row | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setStudents((await fetchAllStudents()) as Row[]);
      setError("");
    } catch {
      setError("Failed to load students");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, []);

  const save = async (form: Row) => {
    if (!editing) return;
    try {
      await updateStudent(editing.id, {
        first_name: form.first_name,
        last_name: form.last_name,
        email: form.email,
      });
      await load();
      setEditing(null);
      setSuccess("Student profile updated successfully!");
      setError("");
      setTimeout(() => setSuccess(""), 3000);
    } catch {
      setError("Failed to update student. Please try again.");
    }
  };

  return (
    <div className="p-8 max-md:p-4">
      <PageHeader title="Students Management" subtitle="Manage student accounts and profiles" />

      {success && <SuccessBanner>{success}</SuccessBanner>}
      {error && (
        <ErrorBanner message={error} onDismiss={() => setError("")} className={ERROR_SCOPED} />
      )}

      <DataTable
        columns={COLUMNS}
        data={students}
        onEdit={setEditing}
        loading={loading}
        exportFilename="students"
      />

      {editing && (
        <EditModal
          isOpen
          onClose={() => setEditing(null)}
          onSave={save}
          title="Edit Student"
          fields={FIELDS}
          initialData={editing}
        />
      )}
    </div>
  );
}
