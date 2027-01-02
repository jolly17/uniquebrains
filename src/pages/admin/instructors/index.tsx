import { useState } from "react";

import {
  useAdminBanner,
  useAdminInstructors,
  useSetSuspended,
  useUpdateProfile,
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
  const update = useUpdateProfile();
  const suspend = useSetSuspended();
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
          // a string once typed in, the column is a list
          expertise:
            typeof form.expertise === "string"
              ? form.expertise
                  .split(",")
                  .map((s: string) => s.trim())
                  .filter(Boolean)
              : form.expertise,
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
    const suspended = !toSuspend.is_suspended;
    try {
      await suspend.mutateAsync({ id: toSuspend.id, suspended });
      flash(
        `Instructor "${toSuspend.first_name} ${toSuspend.last_name}" has been ${suspended ? "suspended" : "unsuspended"}.`,
      );
    } catch {
      setError("Failed to update the suspension. Please try again.");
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
      <PageHeader title="Teachers with courses" subtitle="Members with a published course" />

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
          title={toSuspend.is_suspended ? "Unsuspend instructor?" : "Suspend instructor?"}
          busy={suspend.isPending}
          confirmLabel={toSuspend.is_suspended ? "Unsuspend" : "Suspend instructor"}
          busyLabel="Saving..."
          onCancel={() => setToSuspend(null)}
          onConfirm={confirmSuspend}
        >
          <p>
            <strong>
              {toSuspend.first_name} {toSuspend.last_name}
            </strong>
          </p>
          {toSuspend.is_suspended ? (
            <p>Their published courses show again, and they can take new courses and students.</p>
          ) : (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4">
              <p className="mb-2 font-semibold text-foreground">Until you unsuspend them:</p>
              <ul className="list-disc pl-5 text-sm text-destructive [&>li]:mb-1">
                <li>Their courses are hidden from the public</li>
                <li>They can't create courses, and nobody new can enrol</li>
                <li>Students already enrolled keep access</li>
              </ul>
            </div>
          )}
        </ConfirmDialog>
      )}
    </div>
  );
}
