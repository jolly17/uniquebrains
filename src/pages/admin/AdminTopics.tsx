import { useEffect, useState } from "react";

import { MessageSquare, Star } from "lucide-react";

import { ADMIN_CARD, ErrorBanner, PageHeader, SuccessBanner } from "@/components/admin/AdminUI";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { FormDialog } from "@/components/common/FormDialog";
import { FormField } from "@/components/common/FormField";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editing, setEditing] = useState<{ topic: Topic; mode: "image" | "details" } | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [updating, setUpdating] = useState(false);
  const [deletingTopic, setDeletingTopic] = useState<Topic | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [previewOk, setPreviewOk] = useState(true);

  const flash = (msg: string) => {
    setSuccess(msg);
    setError("");
    setTimeout(() => setSuccess(""), 3000);
  };
  const fail = (msg: string) => {
    setError(msg);
    setSuccess("");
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
    setError("");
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
    setError("");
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
      <div className="mx-auto w-full max-w-page">
        <p role="status" className="sr-only">
          Loading topics...
        </p>
        <div aria-hidden="true" className="flex flex-col gap-6">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={cn(ADMIN_CARD, "flex flex-col items-start gap-4 p-4 sm:p-6 md:flex-row md:gap-6")}
            >
              <Skeleton className="h-36 w-full shrink-0 rounded-lg md:h-24 md:w-48" />
              <div className="flex flex-1 flex-col gap-3">
                <Skeleton className="h-6 w-1/3" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-1/4" />
              </div>
              <div className="flex gap-2">
                <Skeleton className="h-9 w-24" />
                <Skeleton className="h-9 w-24" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-page">
      <PageHeader
        title="Manage community topics"
        subtitle="Update topic cover images and featured status"
      />

      {success && <SuccessBanner>{success}</SuccessBanner>}
      {error && <ErrorBanner message={error} onDismiss={() => setError("")} />}

      {topics.length === 0 && !error ? (
        <div className="flex flex-col items-center gap-3 p-12 text-center text-muted-foreground">
          <MessageSquare aria-hidden="true" className="size-10" />
          <p>No community topics found</p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {topics.map((t) => (
            <div
              key={t.id}
              className={cn(ADMIN_CARD, "flex flex-col items-start gap-4 p-4 sm:p-6 md:flex-row md:gap-6")}
            >
              <div className="h-36 w-full shrink-0 overflow-hidden rounded-lg md:h-24 md:w-48">
                <img
                  src={t.cover_image_url ?? undefined}
                  alt={t.name}
                  onError={(e) => (e.currentTarget.src = FALLBACK_IMG)}
                  className="size-full object-cover"
                />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <h2 className="text-xl font-bold break-words text-foreground">{t.name}</h2>
                <p className="text-muted-foreground">{t.description}</p>
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <span className="font-mono break-all text-muted-foreground">Slug: {t.slug}</span>
                  <StatusBadge tone={t.is_featured ? "info" : "neutral"}>
                    {t.is_featured && <Star aria-hidden="true" />}
                    {t.is_featured ? "Featured" : "Not featured"}
                  </StatusBadge>
                </div>
              </div>
              <div className="flex w-full flex-wrap gap-2 md:w-auto md:max-w-48 md:flex-col">
                <Button
                  type="button"
                  onClick={() => {
                    setEditing({ topic: t, mode: "details" });
                    setName(t.name || "");
                    setDescription(t.description || "");
                  }}
                  variant="outline"
                  size="sm"
                  className="max-md:flex-1"
                >
                  Edit details
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setEditing({ topic: t, mode: "image" });
                    setImageUrl(t.cover_image_url || "");
                  }}
                  variant="outline"
                  size="sm"
                  className="max-md:flex-1"
                >
                  Change image
                </Button>
                <Button
                  type="button"
                  onClick={() => toggleFeatured(t)}
                  variant="secondary"
                  size="sm"
                  className="max-md:flex-1"
                >
                  {t.is_featured ? "Unfeature" : "Feature"}
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setDeletingTopic(t);
                    setError("");
                  }}
                  variant="destructive"
                  size="sm"
                  className="max-md:flex-1"
                >
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing?.mode === "image" && (
        <FormDialog
          title="Update cover image"
          description={`Topic: ${editing.topic.name}`}
          busy={updating}
          busyLabel="Updating..."
          submitLabel="Update image"
          submitDisabled={!imageUrl.trim()}
          onClose={closeEdit}
          onSubmit={saveImage}
        >
          <FormField
            id="imageUrl"
            label="Cover image URL"
            hint="Recommended size: 800x400px. Use high-quality images from Unsplash or similar."
          >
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
          </FormField>

          {imageUrl && (
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium">Preview</p>
              <img
                src={imageUrl}
                alt="Preview"
                onError={() => setPreviewOk(false)}
                onLoad={() => setPreviewOk(true)}
                className={cn(
                  "block max-h-72 w-full rounded-lg border border-border object-cover",
                  !previewOk && "hidden",
                )}
              />
            </div>
          )}
        </FormDialog>
      )}

      {editing?.mode === "details" && (
        <FormDialog
          title="Edit topic details"
          description="Update topic name and description"
          busy={updating}
          busyLabel="Updating..."
          submitLabel="Update details"
          submitDisabled={!name.trim() || !description.trim()}
          onClose={closeEdit}
          onSubmit={saveDetails}
        >
          <FormField id="topicName" label="Topic name *" hint={`${name.length}/100 characters`}>
            <Input
              id="topicName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Food & Recipe Ideas"
              maxLength={100}
            />
          </FormField>
          <FormField id="topicDescription" label="Description *">
            <Textarea
              id="topicDescription"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what this topic is about..."
              rows={5}
            />
          </FormField>
        </FormDialog>
      )}

      {deletingTopic && (
        <ConfirmDialog
          title="Delete topic?"
          busy={deleting}
          confirmLabel="Delete topic"
          onCancel={() => setDeletingTopic(null)}
          onConfirm={confirmDelete}
        >
          <p>
            Are you sure you want to delete <strong>{deletingTopic.name}</strong>?
          </p>
          <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 font-medium text-destructive">
            This will permanently delete the topic and all associated questions and answers. This
            action cannot be undone.
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}
