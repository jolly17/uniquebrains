import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog, PageHeader } from "@/components/admin/AdminUI";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BTN_LIP, SHEET } from "@/lib/styles";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type Topic = {
  id: string;
  name: string;
  slug: string;
  description: string;
  cover_image_url: string | null;
  is_featured: boolean;
};

const FALLBACK_IMG = "https://uniquebrains.org/uniquebrains-logo.png.png";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

export default function AdminTopics() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<{ topic: Topic; mode: "image" | "details" } | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [updating, setUpdating] = useState(false);
  const [deletingTopic, setDeletingTopic] = useState<Topic | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [previewOk, setPreviewOk] = useState(true);

  const flash = (msg: string) => {
    toast.success(msg);
  };
  const fail = (msg: string) => {
    toast.error(msg);
  };

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from("topics")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) fail("Failed to load topics");
      else setTopics((data as Topic[]) || []);
      setLoading(false);
    })();
  }, []);

  const patchLocal = (id: string, patch: Partial<Topic>) =>
    setTopics((ts) => ts.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  const closeEdit = () => {
    setEditing(null);
    setImageUrl("");
    setName("");
    setDescription("");
  };

  const update = async (patch: Partial<Topic>, ok: string, bad: string) => {
    if (!editing) return;
    setUpdating(true);
    const { error } = await supabase.from("topics").update(patch).eq("id", editing.topic.id);
    setUpdating(false);
    if (error) return fail(bad);
    patchLocal(editing.topic.id, patch);
    flash(ok);
    closeEdit();
  };

  const saveImage = () => {
    if (!imageUrl.trim()) return fail("Please enter a valid image URL");
    update(
      { cover_image_url: imageUrl.trim() },
      "Topic image updated successfully!",
      "Failed to update topic image",
    );
  };

  const saveDetails = () => {
    if (!name.trim() || !description.trim()) return fail("Please fill in all fields");
    update(
      { name: name.trim(), slug: slugify(name), description: description.trim() },
      "Topic details updated successfully!",
      "Failed to update topic details. The topic name might already exist.",
    );
  };

  const confirmDelete = async () => {
    if (!deletingTopic) return;
    setDeleting(true);
    const { error } = await supabase.from("topics").delete().eq("id", deletingTopic.id);
    setDeleting(false);
    if (error) {
      const msg = error.message || "";
      fail(
        /foreign key|violates|referenced/.test(msg)
          ? "Cannot delete this topic because it has associated questions. Please delete the questions first."
          : `Failed to delete topic: ${msg || "It may have associated questions that must be removed first."}`,
      );
    } else {
      setTopics((ts) => ts.filter((t) => t.id !== deletingTopic.id));
      flash("Topic deleted successfully!");
    }
    setDeletingTopic(null);
  };

  const toggleFeatured = async (t: Topic) => {
    const { error } = await supabase
      .from("topics")
      .update({ is_featured: !t.is_featured })
      .eq("id", t.id);
    if (error) return fail("Failed to update featured status");
    patchLocal(t.id, { is_featured: !t.is_featured });
    flash(`Topic ${!t.is_featured ? "featured" : "unfeatured"} successfully!`);
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-10 w-64" />
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 w-full" />
        ))}
        <p role="status" className="sr-only">
          Loading topics...
        </p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Manage Community Topics"
        subtitle="Update topic cover images and featured status"
      />

      {topics.length === 0 ? (
        <p className="text-(--muted-ink)">No community topics found</p>
      ) : (
        <div className="flex flex-col gap-4">
          {topics.map((t) => (
            <div
              key={t.id}
              className={cn(
                SHEET,
                "flex items-center gap-5 p-4 max-md:flex-col max-md:items-stretch",
              )}
            >
              <div className="aspect-[2/1] w-[200px] shrink-0 overflow-hidden rounded-lg max-md:w-full">
                <img
                  src={t.cover_image_url ?? undefined}
                  alt={t.name}
                  onError={(e) => (e.currentTarget.src = FALLBACK_IMG)}
                  className="size-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col gap-2">
                <h3 className="m-0 text-[1.25rem]">{t.name}</h3>
                <p className="m-0 text-[1rem] text-(--muted-ink)">{t.description}</p>
                <div className="flex items-center gap-3 text-[0.9375rem]">
                  <span className="font-mono text-(--muted-ink)">Slug: {t.slug}</span>
                  <Badge variant={t.is_featured ? "default" : "outline"}>
                    {t.is_featured ? "Featured" : "Not Featured"}
                  </Badge>
                </div>
              </div>
              <div className="flex flex-col gap-2 max-md:flex-row max-md:flex-wrap">
                <Button
                  className={cn(BTN_LIP.default, BTN_LIP.sm)}
                  size="sm"
                  onClick={() => {
                    setEditing({ topic: t, mode: "details" });
                    setName(t.name || "");
                    setDescription(t.description || "");
                  }}
                >
                  Edit Details
                </Button>
                <Button
                  className={cn(BTN_LIP.default, BTN_LIP.sm)}
                  size="sm"
                  onClick={() => {
                    setEditing({ topic: t, mode: "image" });
                    setImageUrl(t.cover_image_url || "");
                  }}
                >
                  Change Image
                </Button>
                <Button
                  className={cn(BTN_LIP.outline, BTN_LIP.sm)}
                  variant="outline"
                  size="sm"
                  onClick={() => toggleFeatured(t)}
                >
                  {t.is_featured ? "Unfeature" : "Feature"}
                </Button>
                <Button
                  className={cn(BTN_LIP.destructive, BTN_LIP.sm)}
                  variant="destructive"
                  size="sm"
                  onClick={() => setDeletingTopic(t)}
                >
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={editing?.mode === "image"} onOpenChange={(o) => !o && !updating && closeEdit()}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>Update Cover Image</DialogTitle>
            <DialogDescription>Topic: {editing?.topic.name}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="imageUrl">Cover Image URL</Label>
            <Input
              type="url"
              id="imageUrl"
              value={imageUrl}
              onChange={(e) => {
                setImageUrl(e.target.value);
                setPreviewOk(true);
              }}
              placeholder="https://example.com/image.jpg"
            />
            <p className="m-0 text-[0.9375rem] text-(--muted-ink)">
              Recommended size: 800x400px. Use high-quality images from Unsplash or similar.
            </p>
          </div>
          {imageUrl && (
            <div className="flex flex-col gap-2">
              <Label>Preview:</Label>
              <img
                src={imageUrl}
                alt="Preview"
                onError={() => setPreviewOk(false)}
                onLoad={() => setPreviewOk(true)}
                className={cn(
                  "block max-h-[240px] w-full rounded-xl border border-(--line) object-cover",
                  !previewOk && "hidden",
                )}
              />
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button
              className={cn(BTN_LIP.outline, BTN_LIP.sm)}
              variant="outline"
              size="sm"
              onClick={closeEdit}
              disabled={updating}
            >
              Cancel
            </Button>
            <Button
              className={cn(BTN_LIP.default, BTN_LIP.sm)}
              size="sm"
              onClick={saveImage}
              disabled={updating || !imageUrl.trim()}
            >
              {updating ? "Updating..." : "Update Image"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={editing?.mode === "details"}
        onOpenChange={(o) => !o && !updating && closeEdit()}
      >
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>Edit Topic Details</DialogTitle>
            <DialogDescription>Update topic name and description</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="topicName">Topic Name *</Label>
            <Input
              id="topicName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Food & Recipe Ideas"
              maxLength={100}
            />
            <p className="m-0 text-[0.9375rem] text-(--muted-ink)">{name.length}/100 characters</p>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="topicDescription">Description *</Label>
            <Textarea
              id="topicDescription"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what this topic is about..."
              rows={5}
            />
          </div>
          <DialogFooter className="gap-2">
            <Button
              className={cn(BTN_LIP.outline, BTN_LIP.sm)}
              variant="outline"
              size="sm"
              onClick={closeEdit}
              disabled={updating}
            >
              Cancel
            </Button>
            <Button
              className={cn(BTN_LIP.default, BTN_LIP.sm)}
              size="sm"
              onClick={saveDetails}
              disabled={updating || !name.trim() || !description.trim()}
            >
              {updating ? "Updating..." : "Update Details"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {deletingTopic && (
        <ConfirmDialog
          title="Delete Topic"
          busy={deleting}
          confirmLabel="Delete Topic"
          onCancel={() => setDeletingTopic(null)}
          onConfirm={confirmDelete}
        >
          <p>Are you sure you want to delete &quot;{deletingTopic.name}&quot;?</p>
          <p className="font-medium text-(--danger)">
            This will permanently delete the topic and all associated questions and answers. This
            action cannot be undone.
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}
