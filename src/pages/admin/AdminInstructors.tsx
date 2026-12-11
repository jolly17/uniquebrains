import { useEffect, useState } from "react";

import { ErrorBanner, PageHeader, SuccessBanner } from "@/components/admin/AdminUI";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { StatusBadge } from "@/components/common/StatusBadge";
import DataTable, { type Column, type Row } from "@/components/admin/DataTable";
import EditModal, { type Field } from "@/components/admin/EditModal";
import { Button } from "@/components/ui/button";
import { fetchAllInstructors, suspendInstructor, updateInstructor } from "@/services/adminService";

type Instructor = Row & {
  id: string;
  first_name: string;
  last_name: string;
  is_suspended?: boolean;
  courses_count?: number;
};

const FIELDS: Field[] = [
  { key: "first_name", label: "First name", type: "text", required: true },
  { key: "last_name", label: "Last name", type: "text", required: true },
  { key: "email", label: "Email", type: "email", required: true, disabled: true },
  { key: "bio", label: "Bio", type: "textarea" },
  { key: "expertise", label: "Expertise", type: "text" },
];

const joined = (v?: string) =>
  v
    ? new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "-";

export default function AdminInstructors() {
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editing, setEditing] = useState<Instructor | null>(null);
  const [toSuspend, setToSuspend] = useState<Instructor | null>(null);
  const [suspending, setSuspending] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setInstructors((await fetchAllInstructors()) as Instructor[]);
      setError("");
    } catch {
      setError("Failed to load instructors");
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
    setError("");
    setTimeout(() => setSuccess(""), 3000);
  };

  const save = async (form: Row) => {
    if (!editing) return;
    try {
      await updateInstructor(editing.id, {
        first_name: form.first_name,
        last_name: form.last_name,
        bio: form.bio,
        expertise: form.expertise,
      });
      await load();
      setEditing(null);
      flash("Instructor profile updated successfully!");
    } catch {
      setError("Failed to update instructor. Please try again.");
    }
  };

  const confirmSuspend = async () => {
    if (!toSuspend) return;
    setSuspending(true);
    setError("");
    try {
      await suspendInstructor(toSuspend.id);
      await load();
      flash(
        `Instructor "${toSuspend.first_name} ${toSuspend.last_name}" has been suspended. All their courses have been unpublished.`,
      );
    } catch {
      setError("Failed to suspend instructor. Please try again.");
    } finally {
      setToSuspend(null);
      setSuspending(false);
    }
  };

  const columns: Column<Instructor>[] = [
    {
      key: "first_name",
      label: "Name",
      render: (_, row) => (
        <div className="flex flex-col gap-1">
          <span className="font-semibold text-foreground">
            {row.first_name} {row.last_name}
          </span>
          {row.is_suspended && (
            <StatusBadge tone="bad">Suspended</StatusBadge>
          )}
        </div>
      ),
    },
    { key: "email", label: "Email" },
    { key: "courses_count", label: "Courses" },
    { key: "students_taught", label: "Students taught" },
    { key: "created_at", label: "Joined", render: (v) => joined(v) },
    {
      key: "id",
      label: "Actions",
      render: (_, row) => (
        <div className="flex gap-2">
          {row.is_suspended ? (
            <span className="text-sm font-medium text-destructive italic">Suspended</span>
          ) : (
            <Button
              type="button"
              title="Suspend instructor and unpublish all courses"
              onClick={(e) => {
                e.stopPropagation();
                setToSuspend(row);
                setError("");
              }}
              variant="destructive"
              size="sm"
            >
              Suspend
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="mx-auto w-full max-w-page">
      <PageHeader
        title="Instructors management"
        subtitle="Manage instructor accounts and profiles"
      />

      {success && <SuccessBanner>{success}</SuccessBanner>}
      {error && <ErrorBanner message={error} onDismiss={() => setError("")} />}

      <DataTable
        columns={columns}
        data={instructors}
        onEdit={setEditing}
        loading={loading}
        exportFilename="instructors"
      />

      {editing && (
        <EditModal
          isOpen
          onClose={() => setEditing(null)}
          onSave={save}
          title="Edit instructor"
          fields={FIELDS}
          initialData={editing}
        />
      )}

      {toSuspend && (
        <ConfirmDialog
          title="Suspend instructor?"
          busy={suspending}
          confirmLabel="Suspend instructor"
          busyLabel="Suspending..."
          onCancel={() => setToSuspend(null)}
          onConfirm={confirmSuspend}
        >
          <p>
            Are you sure you want to suspend{" "}
            <strong>
              {toSuspend.first_name} {toSuspend.last_name}
            </strong>
            ?
          </p>
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4">
            <p className="mb-2 font-semibold text-foreground">This action will:</p>
            <ul className="list-disc pl-5 text-sm text-destructive [&>li]:mb-1">
              <li>Unpublish all of their courses ({toSuspend.courses_count || 0} courses)</li>
              <li>Mark their account as suspended</li>
              <li>Students will no longer see their courses</li>
            </ul>
          </div>
        </ConfirmDialog>
      )}
    </div>
  );
}
