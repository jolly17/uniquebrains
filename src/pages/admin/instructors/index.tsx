import { useState } from "react";

import {
  useAdminBanner,
  useAdminInstructors,
  useSuspendInstructor,
  useUpdateInstructor,
} from "@/apis/admin";
import { ErrorBanner, PageHeader, SuccessBanner } from "@/components/admin/AdminUI";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { DataTable } from "@/components/ui/data-table";
import EditModal, { type Row } from "@/components/admin/EditModal";

import { getColumns } from "./columns";
import { FIELDS } from "./constants";
import type { Instructor } from "./types";

export default function AdminInstructors() {
  const { data, isPending, error: loadError } = useAdminInstructors();
  const update = useUpdateInstructor();
  const suspend = useSuspendInstructor();
  const { error, success, setError, flash, dismiss } = useAdminBanner(
    loadError,
    "Failed to load instructors",
  );
  const [editing, setEditing] = useState<Instructor | null>(null);
  const [toSuspend, setToSuspend] = useState<Instructor | null>(null);
  const instructors = (data ?? []) as Instructor[];

  const save = async (form: Row) => {
    if (!editing) return;
    try {
      await update.mutateAsync({
        id: editing.id,
        updates: {
          first_name: form.first_name,
          last_name: form.last_name,
          bio: form.bio,
          expertise: form.expertise,
        },
      });
      setEditing(null);
      flash("Instructor profile updated successfully!");
    } catch {
      setError("Failed to update instructor. Please try again.");
    }
  };

  const confirmSuspend = async () => {
    if (!toSuspend) return;
    setError("");
    try {
      await suspend.mutateAsync(toSuspend.id);
      flash(
        `Instructor "${toSuspend.first_name} ${toSuspend.last_name}" has been suspended. All their courses have been unpublished.`,
      );
    } catch {
      setError("Failed to suspend instructor. Please try again.");
    } finally {
      setToSuspend(null);
    }
  };

  const columns = getColumns((row) => {
    setToSuspend(row);
    setError("");
  });

  return (
    <div className="mx-auto w-full max-w-page">
      <PageHeader
        title="Instructors management"
        subtitle="Manage instructor accounts and profiles"
      />

      {success && <SuccessBanner>{success}</SuccessBanner>}
      {error && <ErrorBanner message={error} onDismiss={dismiss} />}

      <DataTable
        columns={columns}
        data={instructors}
        onEdit={setEditing}
        loading={isPending}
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
          busy={suspend.isPending}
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
