import { useEffect, useState, type DragEvent } from "react";

import { ChevronDown, ChevronUp, GripVertical, ArrowUpDown, Check } from "lucide-react";

import {
  ADMIN_CARD,
  ErrorBanner,
  PageHeader,
  SuccessBanner,
  WARNING_TEXT,
} from "@/components/admin/AdminUI";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { StatusBadge } from "@/components/common/StatusBadge";
import DataTable, { type Column, type Row } from "@/components/admin/DataTable";
import EditModal, { type Field } from "@/components/admin/EditModal";
import { Button } from "@/components/ui/button";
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

const published = (on: boolean) => (on ? "good" : "neutral");

const COLUMNS: Column<Course>[] = [
  { key: "title", label: "Title" },
  { key: "instructor_name", label: "Instructor" },
  { key: "category", label: "Category" },
  {
    key: "is_published",
    label: "Status",
    render: (v) => (
      <StatusBadge tone={published(v)}>{v ? "Published" : "Draft"}</StatusBadge>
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
    <div className="mx-auto w-full max-w-page">
      <PageHeader title="Courses management" subtitle="Manage all courses on the platform">
        {!order && !loading && courses.length > 1 && (
          <Button
            type="button"
            onClick={() => setOrder([...courses])}
            variant="outline"
            size="sm"
          >
            <ArrowUpDown aria-hidden="true" />
            Reorder courses
          </Button>
        )}
      </PageHeader>

      {success && <SuccessBanner>{success}</SuccessBanner>}
      {error && <ErrorBanner message={error} onDismiss={() => setError("")} />}

      {order ? (
        <div className={cn(ADMIN_CARD, "overflow-hidden")}>
          <div className="flex flex-col items-start justify-between gap-4 border-b border-border bg-muted px-4 py-4 sm:flex-row sm:items-center sm:px-6 sm:py-5">
            <div>
              <h2 className="m-0 mb-1 text-lg font-semibold text-foreground">Reorder courses</h2>
              <p className="m-0 text-sm leading-relaxed text-muted-foreground">
                Drag and drop courses or use the arrow buttons to rearrange their display order.
                This order will be used on the public courses page.
              </p>
            </div>
            <div className="flex w-full shrink-0 gap-3 sm:w-auto">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setOrder(null);
                  setDragged(null);
                }}
                disabled={savingOrder}
                className="flex-1 sm:flex-none"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={saveOrder}
                disabled={savingOrder}
                className="flex-1 sm:flex-none"
              >
                <Check aria-hidden="true" />
                {savingOrder ? "Saving..." : "Save order"}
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
                  "my-1 flex cursor-grab items-center gap-2 rounded-xl border border-border bg-card px-3 py-3 transition-colors select-none hover:border-primary/50 hover:bg-muted sm:gap-3 sm:px-4",
                  dragged === i &&
                    "border-primary bg-primary/10 opacity-50",
                )}
              >
                <GripVertical
                  aria-hidden="true"
                  className="hidden size-5 shrink-0 text-muted-foreground sm:block"
                />
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-sm font-semibold text-muted-foreground">
                  {i + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-foreground">{c.title}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span>{c.instructor_name}</span>
                    <span>{c.category}</span>
                    <StatusBadge tone={published(c.is_published)}>
                      {c.is_published ? "Published" : "Draft"}
                    </StatusBadge>
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  {[
                    { to: i - 1, icon: ChevronUp, title: "Move up", off: i === 0 },
                    { to: i + 1, icon: ChevronDown, title: "Move down", off: i === order.length - 1 },
                  ].map((b) => (
                    <Button
                      key={b.title}
                      type="button"
                      title={b.title}
                      aria-label={b.title}
                      disabled={b.off}
                      onClick={() => move(i, b.to)}
                      variant="outline"
                      size="icon"
                    >
                      <b.icon aria-hidden="true" />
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
          title="Edit course"
          fields={FIELDS}
          initialData={editing}
        />
      )}

      {toDelete && (
        <ConfirmDialog
          title="Delete course?"
          busy={deleting}
          onCancel={() => setToDelete(null)}
          onConfirm={confirmDelete}
        >
          <p>
            Are you sure you want to delete "<strong>{toDelete.title}</strong>"?
          </p>
          {(toDelete.enrollment_count ?? 0) > 0 && (
            <p className={WARNING_TEXT}>
              This course has {toDelete.enrollment_count} enrollment(s). Deleting may fail if
              there are active enrollments or sessions.
            </p>
          )}
          <p className={WARNING_TEXT}>This action cannot be undone.</p>
        </ConfirmDialog>
      )}
    </div>
  );
}
