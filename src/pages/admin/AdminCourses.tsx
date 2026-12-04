import { useEffect, useState, type DragEvent } from "react";

import {
  ConfirmDialog,
  ErrorBanner,
  PageHeader,
  SuccessBanner,
  WARNING_TEXT,
} from "@/components/admin/AdminUI";
import DataTable, { type Column, type Row } from "@/components/admin/DataTable";
import EditModal, { type Field } from "@/components/admin/EditModal";
import { BTN_SECONDARY } from "@/lib/styles";
import { cn } from "@/lib/utils";
import {
  deleteCourse,
  fetchAllCourses,
  updateCourse,
  updateCourseOrder,
} from "@/services/adminService";

type Course = Row & {
  id: string;
  title: string;
  instructor_name?: string;
  category?: string;
  is_published: boolean;
  enrollment_count?: number;
};

const options = (values: (string | undefined)[]) =>
  [...new Set(values.filter(Boolean) as string[])].sort().map((v) => ({ value: v, label: v }));

const STATUS_BADGE = "inline-block rounded-full px-3 py-1 text-[12px] font-semibold capitalize";
const published = (on: boolean) =>
  on ? "bg-[#d1fae5] text-[#065f46]" : "bg-[#fef3c7] text-[#92400e]";

const COLUMNS: Column<Course>[] = [
  { key: "title", label: "Title" },
  { key: "instructor_name", label: "Instructor" },
  { key: "category", label: "Category" },
  {
    key: "is_published",
    label: "Status",
    render: (v) => (
      <span className={cn(STATUS_BADGE, published(v))}>{v ? "Published" : "Draft"}</span>
    ),
  },
  { key: "enrollment_count", label: "Enrollments" },
  {
    key: "created_at",
    label: "Created",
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
  { key: "title", label: "Title", type: "text", required: true },
  { key: "description", label: "Description", type: "textarea", required: true },
  { key: "category", label: "Category", type: "text", required: true },
  {
    key: "status",
    label: "Status",
    type: "select",
    required: true,
    options: [
      { value: "draft", label: "Draft" },
      { value: "published", label: "Published" },
    ],
  },
];

export default function AdminCourses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editing, setEditing] = useState<Course | null>(null);
  const [toDelete, setToDelete] = useState<Course | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [order, setOrder] = useState<Course[] | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const [dragged, setDragged] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setCourses((await fetchAllCourses()) as Course[]);
      setError("");
    } catch {
      setError("Failed to load courses");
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
    setTimeout(() => setSuccess(""), 3000);
  };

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
      await updateCourse(editing.id, {
        title: form.title,
        description: form.description,
        category: form.category,
        is_published: form.status === "published",
      });
      await load();
      setEditing(null);
      flash("Course updated successfully!");
    } catch {
      setError("Failed to update course. Please try again.");
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    setError("");
    try {
      await deleteCourse(toDelete.id);
      await load();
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
      setDeleting(false);
    }
  };

  const move = (from: number, to: number) => {
    if (!order || to < 0 || to >= order.length) return;
    const next = [...order];
    next.splice(to, 0, ...next.splice(from, 1));
    setOrder(next);
  };

  const saveOrder = async () => {
    if (!order) return;
    setSavingOrder(true);
    setError("");
    try {
      await updateCourseOrder(order.map((c, i) => ({ id: c.id, display_order: i + 1 })));
      setCourses(order.map((c, i) => ({ ...c, display_order: i + 1 })));
      setOrder(null);
      flash(
        "Course order saved successfully! This order will be reflected on the public courses page.",
      );
    } catch {
      setError("Failed to save course order. Please try again.");
    } finally {
      setSavingOrder(false);
    }
  };

  const dragStart = (e: DragEvent, i: number) => {
    setDragged(i);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(i));
  };

  const dragEnter = (e: DragEvent, i: number) => {
    e.preventDefault();
    if (dragged !== null && dragged !== i) {
      move(dragged, i);
      setDragged(i);
    }
  };

  return (
    <div className="p-8 max-md:p-4">
      <PageHeader title="Courses Management" subtitle="Manage all courses on the platform" leaked>
        {!order && !loading && courses.length > 1 && (
          <button
            type="button"
            onClick={() => setOrder([...courses])}
            className="cursor-pointer rounded-lg border-2 border-[#6366f1] bg-white px-4 py-2 text-[0.875rem] font-semibold whitespace-nowrap text-[#6366f1] transition-all duration-200 hover:bg-[#6366f1] hover:text-white"
          >
            ↕ Reorder Courses
          </button>
        )}
      </PageHeader>

      {success && <SuccessBanner>{success}</SuccessBanner>}
      {error && <ErrorBanner message={error} onDismiss={() => setError("")} />}

      {order ? (
        <div className="overflow-hidden rounded-xl border-2 border-[#e0e7ff] bg-white dark:border-[#374151] dark:bg-[#1f2937]">
          <div className="flex items-center justify-between gap-4 border-b-2 border-[#e0e7ff] bg-[#eef2ff] px-6 py-5 max-md:flex-col max-md:items-start dark:border-[#374151] dark:bg-[#111827]">
            <div>
              <h2 className="m-0 mb-1 text-[1.125rem] text-[#4338ca] dark:text-[#a5b4fc]">
                ↕ Reorder Courses
              </h2>
              <p className="m-0 text-[0.8125rem] leading-[1.8] text-[#6366f1]">
                Drag and drop courses or use the arrow buttons to rearrange their display order.
                This order will be used on the public courses page.
              </p>
            </div>
            <div className="flex shrink-0 gap-3 max-md:w-full">
              <button
                type="button"
                className={cn(BTN_SECONDARY, "max-md:flex-1")}
                onClick={() => {
                  setOrder(null);
                  setDragged(null);
                }}
                disabled={savingOrder}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveOrder}
                disabled={savingOrder}
                className="cursor-pointer rounded-md border-none bg-[#6366f1] px-5 py-2 text-[0.875rem] font-semibold text-white transition-[background] duration-200 hover:bg-[#4f46e5] disabled:cursor-not-allowed disabled:bg-[#a5b4fc] max-md:flex-1"
              >
                {savingOrder ? "Saving..." : "✓ Save Order"}
              </button>
            </div>
          </div>

          <div className="p-2">
            {order.map((c, i) => (
              <div
                key={c.id}
                draggable
                onDragStart={(e) => dragStart(e, i)}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                }}
                onDragEnter={(e) => dragEnter(e, i)}
                onDragEnd={() => setDragged(null)}
                className={cn(
                  "my-1 flex cursor-grab items-center gap-3 rounded-lg border border-[#e5e7eb] bg-white px-4 py-3.5 transition-all duration-150 ease-in-out select-none hover:border-[#c7d2fe] hover:bg-[#fafafe] hover:shadow-[0_1px_3px_rgba(99,102,241,0.1)] dark:border-[#374151] dark:bg-[#1f2937] dark:hover:bg-[#111827]",
                  dragged === i &&
                    "border-[#6366f1] bg-[#eef2ff] opacity-50 shadow-[0_4px_12px_rgba(99,102,241,0.2)] hover:border-[#6366f1] hover:bg-[#eef2ff]",
                )}
              >
                <div
                  className="flex w-6 shrink-0 cursor-grab items-center justify-center text-[#9ca3af]"
                  title="Drag to reorder"
                >
                  <span className="text-[1.25rem] leading-none tracking-[2px]">⠿</span>
                </div>
                <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-[#f3f4f6] text-[0.8125rem] font-bold text-[#6b7280]">
                  {i + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[0.9375rem] font-semibold text-[light-dark(#1f2937,#f9fafb)] max-md:text-[0.875rem]">
                    {c.title}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[0.8125rem] text-[#6b7280] max-md:text-[0.75rem]">
                    <span>{c.instructor_name}</span>
                    <span className="text-[#d1d5db]">•</span>
                    <span>{c.category}</span>
                    <span className="text-[#d1d5db]">•</span>
                    <span
                      className={cn(
                        "rounded-xl px-2 py-0.5 text-[0.75rem] font-medium",
                        published(c.is_published),
                      )}
                    >
                      {c.is_published ? "Published" : "Draft"}
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col gap-1">
                  {[
                    { to: i - 1, label: "▲", title: "Move up", off: i === 0 },
                    { to: i + 1, label: "▼", title: "Move down", off: i === order.length - 1 },
                  ].map((b) => (
                    <button
                      key={b.title}
                      type="button"
                      title={b.title}
                      disabled={b.off}
                      onClick={() => move(i, b.to)}
                      className="flex size-7 cursor-pointer items-center justify-center rounded-sm border border-[#d1d5db] bg-white text-[0.625rem] text-[#6b7280] transition-all duration-150 enabled:hover:border-[#6366f1] enabled:hover:bg-[#eef2ff] enabled:hover:text-[#6366f1] disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <DataTable
          columns={COLUMNS}
          data={courses}
          onEdit={(c) => setEditing({ ...c, status: c.is_published ? "published" : "draft" })}
          onDelete={(c) => {
            setToDelete(c);
            setError("");
          }}
          loading={loading}
          filters={filters}
          exportFilename="courses"
        />
      )}

      {editing && (
        <EditModal
          isOpen
          onClose={() => setEditing(null)}
          onSave={save}
          title="Edit Course"
          fields={FIELDS}
          initialData={editing}
        />
      )}

      {toDelete && (
        <ConfirmDialog
          title="Confirm Delete"
          busy={deleting}
          onCancel={() => setToDelete(null)}
          onConfirm={confirmDelete}
        >
          <p>
            Are you sure you want to delete "<strong>{toDelete.title}</strong>"?
          </p>
          {(toDelete.enrollment_count ?? 0) > 0 && (
            <p className={WARNING_TEXT}>
              ⚠️ This course has {toDelete.enrollment_count} enrollment(s). Deleting may fail if
              there are active enrollments or sessions.
            </p>
          )}
          <p className={WARNING_TEXT}>This action cannot be undone.</p>
        </ConfirmDialog>
      )}
    </div>
  );
}
