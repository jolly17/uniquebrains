import { useEffect, useState } from "react";

import { ERROR_SCOPED, ErrorBanner, PageHeader, SuccessBanner } from "@/components/admin/AdminUI";
import Modal from "@/components/Modal";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/lib/supabase";
import { BTN_CANCEL, FIELD, FORM_GROUP, FORM_HINT, FORM_LABEL } from "@/lib/styles";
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

const SMALL_BTN =
  "cursor-pointer rounded-md border-none px-4 py-2 text-[0.875rem] font-medium whitespace-nowrap transition-all duration-200 max-md:flex-1";
const BIG_BTN =
  "cursor-pointer rounded-md border-none px-6 py-3 text-[1rem] font-medium text-white transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 max-md:w-full";
const CANCEL = cn(
  BTN_CANCEL,
  "cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 max-md:w-full",
);
const INPUT = cn(FIELD, "px-4 py-3 text-[15px]");
const TITLE = "m-0 mb-2 text-[1.5rem] font-bold text-[light-dark(#1f2937,#f9fafb)]";
const SUBTITLE = "m-0 mb-6 text-[#6b7280]";
const ACTIONS = "mt-8 flex justify-end gap-4 max-md:flex-col";
const MODAL = "shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1)]";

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
      <div className="p-8">
        <p role="status" className="sr-only">
          Loading topics...
        </p>
        <div aria-hidden="true" className="flex flex-col gap-6">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="flex items-start gap-6 rounded-xl bg-white p-6 shadow-[0_2px_8px_rgba(0,0,0,0.1)] max-md:flex-col dark:bg-[#1f2937]"
            >
              <Skeleton className="h-[100px] w-[200px] shrink-0 rounded-lg max-md:h-[150px] max-md:w-full" />
              <div className="flex flex-1 flex-col gap-3">
                <Skeleton className="h-6 w-1/3" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-1/4" />
              </div>
              <div className="flex flex-col gap-2 max-md:w-full max-md:flex-row">
                <Skeleton className="h-9 w-32" />
                <Skeleton className="h-9 w-32" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <PageHeader
        title="Manage Community Topics"
        subtitle="Update topic cover images and featured status"
        leaked
      />

      {success && <SuccessBanner>{success}</SuccessBanner>}
      {error && (
        <ErrorBanner message={error} onDismiss={() => setError("")} className={ERROR_SCOPED} />
      )}

      {topics.length === 0 && !error ? (
        <div className="p-12 text-center text-[#6b7280]">
          <span className="mb-4 block text-[3rem]">💬</span>
          <p>No community topics found</p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {topics.map((t) => (
            <div
              key={t.id}
              className="flex items-start gap-6 rounded-xl bg-white p-6 shadow-[0_2px_8px_rgba(0,0,0,0.1)] max-md:flex-col dark:bg-[#1f2937]"
            >
              <div className="h-[100px] w-[200px] shrink-0 overflow-hidden rounded-lg max-md:h-[150px] max-md:w-full">
                <img
                  src={t.cover_image_url ?? undefined}
                  alt={t.name}
                  onError={(e) => (e.currentTarget.src = FALLBACK_IMG)}
                  className="size-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col gap-2">
                <h3 className="m-0 mb-2 text-[1.25rem] font-bold text-[light-dark(#1f2937,#f9fafb)]">
                  {t.name}
                </h3>
                <p className="m-0 mb-4 text-[0.95rem] text-[#6b7280]">{t.description}</p>
                <div className="flex items-center gap-4 text-[0.875rem]">
                  <span className="font-mono text-[#9ca3af]">Slug: {t.slug}</span>
                  <span
                    className={cn(
                      "rounded-xl px-3 py-1 font-medium",
                      t.is_featured && "bg-[#fef3c7] text-[#92400e]",
                    )}
                  >
                    {t.is_featured ? "⭐ Featured" : "Not Featured"}
                  </span>
                </div>
              </div>
              <div className="flex flex-col gap-2 max-md:w-full max-md:flex-row">
                <button
                  type="button"
                  onClick={() => {
                    setEditing({ topic: t, mode: "details" });
                    setName(t.name || "");
                    setDescription(t.description || "");
                  }}
                  className={cn(SMALL_BTN, "bg-[#4f46e5] text-white hover:bg-[#4338ca]")}
                >
                  Edit Details
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditing({ topic: t, mode: "image" });
                    setImageUrl(t.cover_image_url || "");
                  }}
                  className={cn(SMALL_BTN, "bg-[#4f46e5] text-white hover:bg-[#4338ca]")}
                >
                  Change Image
                </button>
                <button
                  type="button"
                  onClick={() => toggleFeatured(t)}
                  className={cn(
                    SMALL_BTN,
                    t.is_featured
                      ? "bg-[#fbbf24] text-[#78350f] hover:bg-[#f59e0b]"
                      : "bg-[#e5e7eb] text-[#374151] hover:bg-[#d1d5db]",
                  )}
                >
                  {t.is_featured ? "Unfeature" : "Feature"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeletingTopic(t);
                    setError("");
                  }}
                  className={cn(SMALL_BTN, "bg-[#ef4444] text-white hover:bg-[#dc2626]")}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing?.mode === "image" && (
        <Modal onClose={closeEdit} className={MODAL}>
          <h2 className={TITLE}>Update Cover Image</h2>
          <p className={SUBTITLE}>Topic: {editing.topic.name}</p>

          <div className={FORM_GROUP}>
            <label htmlFor="imageUrl" className={FORM_LABEL}>
              Cover Image URL
            </label>
            <input
              type="url"
              id="imageUrl"
              value={imageUrl}
              onChange={(e) => {
                setImageUrl(e.target.value);
                setPreviewOk(true);
              }}
              placeholder="https://example.com/image.jpg"
              className={INPUT}
            />
            <span className={FORM_HINT}>
              Recommended size: 800x400px. Use high-quality images from Unsplash or similar.
            </span>
          </div>

          {imageUrl && (
            <div className="relative my-6 inline-block">
              <label className={cn(FORM_LABEL, "text-[15px]")}>Preview:</label>
              <img
                src={imageUrl}
                alt="Preview"
                onError={() => setPreviewOk(false)}
                onLoad={() => setPreviewOk(true)}
                className={cn(
                  "block max-h-[300px] w-full max-w-full rounded-lg border border-[#e5e7eb] object-cover shadow-[0_4px_12px_rgba(0,0,0,0.1)]",
                  !previewOk && "hidden",
                )}
              />
            </div>
          )}

          <div className={ACTIONS}>
            <button type="button" onClick={closeEdit} className={CANCEL} disabled={updating}>
              Cancel
            </button>
            <button
              type="button"
              onClick={saveImage}
              className={cn(BIG_BTN, "bg-[#4f46e5] hover:bg-[#4338ca]")}
              disabled={updating || !imageUrl.trim()}
            >
              {updating ? "Updating..." : "Update Image"}
            </button>
          </div>
        </Modal>
      )}

      {editing?.mode === "details" && (
        <Modal onClose={closeEdit} className={MODAL}>
          <h2 className={TITLE}>Edit Topic Details</h2>
          <p className={SUBTITLE}>Update topic name and description</p>

          <div className={FORM_GROUP}>
            <label htmlFor="topicName" className={FORM_LABEL}>
              Topic Name *
            </label>
            <input
              type="text"
              id="topicName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Food & Recipe Ideas"
              className={INPUT}
              maxLength={100}
            />
            <span className={FORM_HINT}>{name.length}/100 characters</span>
          </div>

          <div className={FORM_GROUP}>
            <label htmlFor="topicDescription" className={FORM_LABEL}>
              Description *
            </label>
            <textarea
              id="topicDescription"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what this topic is about..."
              className={cn(INPUT, "min-h-[200px] resize-y")}
              rows={5}
            />
          </div>

          <div className={ACTIONS}>
            <button type="button" onClick={closeEdit} className={CANCEL} disabled={updating}>
              Cancel
            </button>
            <button
              type="button"
              onClick={saveDetails}
              className={cn(BIG_BTN, "bg-[#4f46e5] hover:bg-[#4338ca]")}
              disabled={updating || !name.trim() || !description.trim()}
            >
              {updating ? "Updating..." : "Update Details"}
            </button>
          </div>
        </Modal>
      )}

      {deletingTopic && (
        <Modal
          onClose={() => !deleting && setDeletingTopic(null)}
          className={cn(MODAL, "max-w-[500px]")}
        >
          <h2 className={TITLE}>Delete Topic</h2>
          <p className={cn(SUBTITLE, "font-semibold text-[#dc2626]")}>
            Are you sure you want to delete &quot;
            <strong className="font-black">{deletingTopic.name}</strong>&quot;?
          </p>
          <p className="my-4 rounded-sm border-l-4 border-[#ef4444] bg-[#fef2f2] p-4 text-[14px] font-medium text-[#dc2626] dark:bg-[rgba(239,68,68,0.12)]">
            This will permanently delete the topic and all associated questions and answers. This
            action cannot be undone.
          </p>

          <div className={ACTIONS}>
            <button
              type="button"
              onClick={() => setDeletingTopic(null)}
              className={CANCEL}
              disabled={deleting}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              className={cn(BIG_BTN, "bg-[#ef4444] hover:bg-[#dc2626]")}
              disabled={deleting}
            >
              {deleting ? "Deleting..." : "Delete Topic"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
