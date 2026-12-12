import { useState, type DragEvent } from "react";
import { Check, ChevronDown, ChevronUp, GripVertical } from "lucide-react";

import { ADMIN_CARD } from "@/components/admin/AdminUI";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { Course } from "../types";
import { published } from "../utils";

// drag or arrow courses into order
export function ReorderList({
  order,
  setOrder,
  saving,
  onCancel,
  onSave,
}: {
  order: Course[];
  setOrder: (order: Course[]) => void;
  saving: boolean;
  onCancel: () => void;
  onSave: () => void;
}) {
  const [dragged, setDragged] = useState<number | null>(null);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length) return;
    const next = [...order];
    next.splice(to, 0, ...next.splice(from, 1));
    setOrder(next);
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
    <div className={cn(ADMIN_CARD, "overflow-hidden")}>
      <div className="flex flex-col items-start justify-between gap-4 border-b border-border bg-muted px-4 py-4 sm:flex-row sm:items-center sm:px-6 sm:py-5">
        <div>
          <h2 className="m-0 mb-1 text-lg font-semibold text-foreground">Reorder courses</h2>
          <p className="m-0 text-sm leading-relaxed text-muted-foreground">
            Drag and drop courses or use the arrow buttons to rearrange their display order. This
            order will be used on the public courses page.
          </p>
        </div>
        <div className="flex w-full shrink-0 gap-3 sm:w-auto">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={saving}
            className="flex-1 sm:flex-none"
          >
            Cancel
          </Button>
          <Button type="button" onClick={onSave} isLoading={saving} className="flex-1 sm:flex-none">
            {!saving && <Check aria-hidden="true" />}
            {saving ? "Saving..." : "Save order"}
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
              dragged === i && "border-primary bg-primary/10 opacity-50",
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
                {
                  to: i + 1,
                  icon: ChevronDown,
                  title: "Move down",
                  off: i === order.length - 1,
                },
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
  );
}
