import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog, PageHeader } from "@/components/admin/AdminUI";
import { Button } from "@/components/ui/button";
import { BTN_LIP, NOTE } from "@/lib/styles";
import { cn } from "@/lib/utils";
import DataTable, { type Column, type Row } from "@/components/admin/DataTable";
import EditModal, { type Field } from "@/components/admin/EditModal";
import { fetchAllInstructors, suspendInstructor, updateInstructor } from "@/services/adminService";

type Instructor = Row & {
  id: string;
  first_name: string;
  last_name: string;
  is_suspended?: boolean;
  courses_count?: number;
};

const FIELDS: Field[] = [
  { key: "first_name", label: "First Name", type: "text", required: true },
  { key: "last_name", label: "Last Name", type: "text", required: true },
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
  const [editing, setEditing] = useState<Instructor | null>(null);
  const [toSuspend, setToSuspend] = useState<Instructor | null>(null);
  const [suspending, setSuspending] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setInstructors((await fetchAllInstructors()) as Instructor[]);
    } catch {
      toast.error("Failed to load instructors");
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
      toast.error("Failed to update instructor. Please try again.");
    }
  };

  const confirmSuspend = async () => {
    if (!toSuspend) return;
    setSuspending(true);
    try {
      await suspendInstructor(toSuspend.id);
      await load();
      flash(
        `Instructor "${toSuspend.first_name} ${toSuspend.last_name}" has been suspended. All their courses have been unpublished.`,
      );
    } catch {
      toast.error("Failed to suspend instructor. Please try again.");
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
          <span className="font-semibold text-(--ink)">
            {row.first_name} {row.last_name}
          </span>
          {row.is_suspended && (
            <span className="inline-block w-fit rounded-full bg-(--color-danger-light) px-2 py-[0.15rem] text-[0.7rem] font-semibold text-(--danger)">
              Suspended
            </span>
          )}
        </div>
      ),
    },
    { key: "email", label: "Email" },
    { key: "courses_count", label: "Courses" },
    { key: "students_taught", label: "Students Taught" },
    { key: "created_at", label: "Joined", render: (v) => joined(v) },
    {
      key: "id",
      label: "Actions",
      render: (_, row) => (
        <div className="flex items-center gap-2">
          {row.is_suspended ? (
            <span className="text-[0.875rem] font-medium text-(--danger) italic">Suspended</span>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className={cn(BTN_LIP.outline, BTN_LIP.sm, "text-destructive")}
              title="Suspend instructor and unpublish all courses"
              onClick={(e) => {
                e.stopPropagation();
                setToSuspend(row);
              }}
            >
              Suspend
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Instructors Management"
        subtitle="Manage instructor accounts and profiles"
      />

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
          title="Edit Instructor"
          fields={FIELDS}
          initialData={editing}
        />
      )}

      {toSuspend && (
        <ConfirmDialog
          title="Suspend Instructor"
          busy={suspending}
          confirmLabel="Suspend Instructor"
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
          <div className={cn(NOTE, "my-4 bg-(--color-danger-light)")}>
            <p className="m-0 mb-2 leading-[1.5] font-semibold text-(--muted-ink)">
              This action will:
            </p>
            <ul className="m-0 pl-5 text-[0.9rem] text-(--danger) [&>li]:mb-1">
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
