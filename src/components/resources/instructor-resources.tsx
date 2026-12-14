import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { useDeleteResource } from "@/apis/resources";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Button } from "@/components/ui/button";
import type { Resource } from "@/services/resourceService";
import { AddResourceDialog } from "./add-resource-dialog";
import { ResourceList } from "./resource-list";

export function InstructorResources({ courseId }: { courseId: string }) {
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<Resource | null>(null);
  const removal = useDeleteResource(courseId);

  return (
    <>
      <ResourceList
        courseId={courseId}
        emptyText="Add files or links your students can use."
        action={
          <Button type="button" onClick={() => setAdding(true)}>
            <Plus aria-hidden="true" />
            Add resource
          </Button>
        }
        itemAction={(r) => (
          <Button
            type="button"
            variant="outline"
            onClick={() => setDeleting(r)}
            aria-label={`Delete ${r.title}`}
          >
            <Trash2 aria-hidden="true" />
            Delete
          </Button>
        )}
      />

      {adding && <AddResourceDialog courseId={courseId} onClose={() => setAdding(false)} />}

      {deleting && (
        <ConfirmDialog
          title="Delete this resource?"
          busy={removal.isPending}
          onCancel={() => setDeleting(null)}
          onConfirm={() => removal.mutate(deleting, { onSuccess: () => setDeleting(null) })}
        >
          <p>"{deleting.title}" will be removed for everyone. This can't be undone.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
