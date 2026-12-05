import { useEffect, useState, type DragEvent } from "react";
import { Warning } from "@phosphor-icons/react";
import { toast } from "sonner";

import { ConfirmDialog, PageHeader, WARNING_TEXT } from "@/components/admin/AdminUI";
import DataTable, { type Column, type Row } from "@/components/admin/DataTable";
import EditModal, { type Field } from "@/components/admin/EditModal";
import { Button } from "@/components/ui/button";
import { BTN_LIP, SHEET } from "@/lib/styles";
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
  on ? "bg-(--color-success-light) text-(--ink)" : "bg-(--color-warning-light) text-(--ink)";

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
    } catch {
      toast.error("Failed to load courses");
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
      toast.error("Failed to update course. Please try again.");
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteCourse(toDelete.id);
      await load();
      flash("Course deleted successfully!");
    } catch (err) {
      const msg = (err as Error).message || "";
      toast.error(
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
    try {
      await updateCourseOrder(order.map((c, i) => ({ id: c.id, display_order: i + 1 })));
      setCourses(order.map((c, i) => ({ ...c, display_order: i + 1 })));
      setOrder(null);
      flash(
        "Course order saved successfully! This order will be reflected on the public courses page.",
      );
    } catch {
      toast.error("Failed to save course order. Please try again.");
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
    <div>
      <PageHeader title="Courses Management" subtitle="Manage all courses on the platform">
        {!order && !loading && courses.length > 1 && (
          <Button
            className={cn(BTN_LIP.outline, BTN_LIP.sm)}
            variant="outline"
            size="sm"
            onClick={() => setOrder([...courses])}
          >
            Reorder Courses
          </Button>
        )}
      </PageHeader>

      {order ? (
        <div className={cn(SHEET, "overflow-hidden")}>
          <div className="flex items-center justify-between gap-4 border-b-[1.5px] border-(--line) bg-(--brand-tint) px-5 py-4 max-md:flex-col max-md:items-start">
            <div>
              <h2 className="m-0 mb-1 text-[1.125rem] text-(--brand-ink)">Reorder Courses</h2>
              <p className="m-0 text-[0.9375rem] leading-normal text-(--ink)">
                Drag and drop courses or use the arrow buttons to rearrange their display order.
                This order will be used on the public courses page.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2 max-md:w-full">
              <Button
                variant="outline"
                size="sm"
                className={cn(BTN_LIP.outline, BTN_LIP.sm, "max-md:flex-1")}
                onClick={() => {
                  setOrder(null);
                  setDragged(null);
                }}
                disabled={savingOrder}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={saveOrder}
                disabled={savingOrder}
                className={cn(BTN_LIP.default, BTN_LIP.sm, "max-md:flex-1")}
              >
                {savingOrder ? "Saving..." : "Save Order"}
              </Button>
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
                  "my-1 flex cursor-grab items-center gap-3 rounded-lg border border-(--line) bg-(--surface) px-4 py-3.5 transition-colors duration-150 ease-in-out select-none hover:bg-(--surface-2)",
                  dragged === i &&
                    "border-(--brand) bg-(--brand-tint) opacity-50 hover:border-(--brand) hover:bg-(--brand-tint)",
                )}
              >
                <div
                  className="flex w-6 shrink-0 cursor-grab items-center justify-center text-(--muted-ink)"
                  title="Drag to reorder"
                >
                  <span className="text-[1.25rem] leading-none">⠿</span>
                </div>
                <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-(--surface-2) text-[0.875rem] font-bold text-(--muted-ink)">
                  {i + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[0.9375rem] font-semibold text-(--ink) max-md:text-[0.875rem]">
                    {c.title}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[0.8125rem] text-(--muted-ink) max-md:text-[0.75rem]">
                    <span>{c.instructor_name}</span>
                    <span className="text-(--ink)">•</span>
                    <span>{c.category}</span>
                    <span className="text-(--ink)">•</span>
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
                    <Button
                      className={cn(BTN_LIP.outline)}
                      key={b.title}
                      variant="outline"
                      size="icon-xs"
                      title={b.title}
                      aria-label={b.title}
                      disabled={b.off}
                      onClick={() => move(i, b.to)}
                    >
                      {b.label}
                    </Button>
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
              <Warning weight="duotone" className="mr-1 inline size-4 align-[-2px]" />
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
