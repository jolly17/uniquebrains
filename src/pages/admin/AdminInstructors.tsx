import { useEffect, useState } from "react";

import {
  ConfirmDialog,
  ERROR_SCOPED,
  ErrorBanner,
  PageHeader,
  SuccessBanner,
} from "@/components/admin/AdminUI";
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
          <span className="font-semibold text-[light-dark(#1f2937,#f9fafb)]">
            {row.first_name} {row.last_name}
          </span>
          {row.is_suspended && (
            <span className="inline-block w-fit rounded-full bg-[#fee2e2] px-2 py-[0.15rem] text-[0.7rem] font-semibold text-[#991b1b]">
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
        <div className="flex gap-2">
          {row.is_suspended ? (
            <span className="text-[0.8rem] font-medium text-[#991b1b] italic">Suspended</span>
          ) : (
            <button
              type="button"
              title="Suspend instructor and unpublish all courses"
              onClick={(e) => {
                e.stopPropagation();
                setToSuspend(row);
                setError("");
              }}
              className="cursor-pointer rounded-md border-none bg-[#fef3c7] px-3 py-[0.4rem] text-[0.8rem] font-medium whitespace-nowrap text-[#92400e] transition-all duration-200 hover:bg-[#fde68a] hover:text-[#78350f]"
            >
              ⛔ Suspend
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="p-8 max-md:p-4">
      <PageHeader
        title="Instructors Management"
        subtitle="Manage instructor accounts and profiles"
      />

      {success && <SuccessBanner>{success}</SuccessBanner>}
      {error && (
        <ErrorBanner message={error} onDismiss={() => setError("")} className={ERROR_SCOPED} />
      )}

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
          title="⚠️ Suspend Instructor"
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
          <div className="my-4 rounded-r-md border-l-4 border-[#ef4444] bg-[#fef2f2] p-4">
            <p className="m-0 mb-2 leading-[1.5] font-semibold text-[light-dark(#4b5563,#d1d5db)]">
              This action will:
            </p>
            <ul className="m-0 pl-5 text-[0.9rem] text-[#7f1d1d] [&>li]:mb-1">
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
