import { useState } from "react";

import { ArrowUpDown } from "lucide-react";

import {
  useAdminBanner,
  useAdminCourses,
  useDeleteAdminCourse,
  useReorderCourses,
  useUpdateAdminCourse,
} from "@/apis/admin";
import { ErrorBanner, PageHeader, SuccessBanner, WARNING_TEXT } from "@/components/admin/AdminUI";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { DataTable } from "@/components/ui/data-table";
import EditModal, { type Row } from "@/components/admin/EditModal";
import { Button } from "@/components/ui/button";

import { columns } from "./columns";
import { ReorderList } from "./components/reorder-list";
import { FIELDS } from "./constants";
import type { Course } from "./types";
import { options } from "./utils";

export default function AdminCourses() {
  const { data, isPending, error: loadError } = useAdminCourses();
  const update = useUpdateAdminCourse();
  const remove = useDeleteAdminCourse();
  const reorder = useReorderCourses();
  const { error, success, setError, flash, dismiss } = useAdminBanner(
    loadError,
    "Failed to load courses",
  );
  const [editing, setEditing] = useState<Course | null>(null);
  const [toDelete, setToDelete] = useState<Course | null>(null);
  const [order, setOrder] = useState<Course[] | null>(null);
  const courses = (data ?? []) as Course[];

  const filters = [
    {
      key: "instructor_name",
      label: "Instructor",
      options: options(courses.map((c) => c.instructor_name)),
    },
    { key: "category", label: "Category", options: options(courses.map((c) => c.category)) },
    {
      key: "is_published",
      label: "Status",
      options: [
        { value: "true", label: "Published" },
        { value: "false", label: "Draft" },
      ],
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
          category: form.category,
          is_published: form.status === "published",
        },
      });
      setEditing(null);
      flash("Course updated successfully!");
    } catch {
      setError("Failed to update course. Please try again.");
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setError("");
    try {
      await remove.mutateAsync(toDelete.id);
      flash("Course deleted successfully!");
    } catch (err) {
      const msg = (err as Error).message || "";
      setError(
        /foreign key|violates|referenced/.test(msg)
          ? "Cannot delete this course because it has enrollments or sessions. Please remove those first, or unpublish the course instead."
          : `Failed to delete course: ${msg || "Unknown error. The course may have associated data (enrollments, sessions) that must be removed first."}`,
      );
    } finally {
      setToDelete(null);
    }
  };

  const saveOrder = async () => {
    if (!order) return;
    setError("");
    try {
      await reorder.mutateAsync(order.map((c, i) => ({ id: c.id, display_order: i + 1 })));
      setOrder(null);
      flash(
        "Course order saved successfully! This order will be reflected on the public courses page.",
      );
    } catch {
      setError("Failed to save course order. Please try again.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-page">
      <PageHeader title="Courses management" subtitle="Manage all courses on the platform">
        {!order && !isPending && courses.length > 1 && (
          <Button type="button" onClick={() => setOrder([...courses])} variant="outline" size="sm">
            <ArrowUpDown aria-hidden="true" />
            Reorder courses
          </Button>
        )}
      </PageHeader>

      {success && <SuccessBanner>{success}</SuccessBanner>}
      {error && <ErrorBanner message={error} onDismiss={dismiss} />}

      {order ? (
        <ReorderList
          order={order}
          setOrder={setOrder}
          saving={reorder.isPending}
          onCancel={() => setOrder(null)}
          onSave={saveOrder}
        />
      ) : (
        <DataTable
          columns={columns}
          data={courses}
          onEdit={(c) => setEditing({ ...c, status: c.is_published ? "published" : "draft" })}
          onDelete={(c) => {
            setToDelete(c);
            setError("");
          }}
          loading={isPending}
          filters={filters}
          exportFilename="courses"
        />
      )}

      {editing && (
        <EditModal
          isOpen
          onClose={() => setEditing(null)}
          onSave={save}
          title="Edit course"
          fields={FIELDS}
          initialData={editing}
        />
      )}

      {toDelete && (
        <ConfirmDialog
          title="Delete course?"
          busy={remove.isPending}
          onCancel={() => setToDelete(null)}
          onConfirm={confirmDelete}
        >
          <p>
            Are you sure you want to delete "<strong>{toDelete.title}</strong>"?
          </p>
          {(toDelete.enrollment_count ?? 0) > 0 && (
            <p className={WARNING_TEXT}>
              This course has {toDelete.enrollment_count} enrollment(s). Deleting may fail if there
              are active enrollments or sessions.
            </p>
          )}
          <p className={WARNING_TEXT}>This action cannot be undone.</p>
        </ConfirmDialog>
      )}
    </div>
  );
}
