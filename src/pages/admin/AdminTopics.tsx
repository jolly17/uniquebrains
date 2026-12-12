import { useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { MessageSquare, Star } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";

import {
  useAdminBanner,
  useAdminTopics,
  useDeleteAdminTopic,
  useUpdateAdminTopic,
} from "@/apis/admin";
import { ADMIN_CARD, ErrorBanner, PageHeader, SuccessBanner } from "@/components/admin/AdminUI";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { FormDialog } from "@/components/common/FormDialog";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  topicDetailsSchema,
  topicImageSchema,
  type TopicDetailsValues,
  type TopicImageValues,
} from "@/schema/admin";
import type { Topic } from "@/services/adminTopicService";

const FALLBACK_IMG = "https://uniquebrains.org/uniquebrains-logo.png.png";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

export default function AdminTopics() {
  const { data: topics = [], isPending, error: loadError } = useAdminTopics();
  const updateTopic = useUpdateAdminTopic();
  const removeTopic = useDeleteAdminTopic();
  const { error, success, setError, setSuccess, flash, dismiss } = useAdminBanner(
    loadError,
    "Failed to load topics",
  );
  const [editing, setEditing] = useState<{ topic: Topic; mode: "image" | "details" } | null>(null);
  const imageForm = useForm<TopicImageValues>({
    resolver: zodResolver(topicImageSchema),
    defaultValues: { imageUrl: "" },
  });
  const detailsForm = useForm<TopicDetailsValues>({
    resolver: zodResolver(topicDetailsSchema),
    defaultValues: { name: "", description: "" },
  });
  const imageUrl = useWatch({ control: imageForm.control, name: "imageUrl" });
  const [name, description] = useWatch({
    control: detailsForm.control,
    name: ["name", "description"],
  });
  const [deletingTopic, setDeletingTopic] = useState<Topic | null>(null);
  const [previewOk, setPreviewOk] = useState(true);
  const updating = updateTopic.isPending;

  const fail = (msg: string) => {
    setError(msg);
    setSuccess("");
  };

  const closeEdit = () => setEditing(null);

  const update = async (patch: Partial<Topic>, ok: string, bad: string) => {
    if (!editing) return;
    try {
      await updateTopic.mutateAsync({ id: editing.topic.id, patch });
      flash(ok);
      closeEdit();
    } catch {
      fail(bad);
    }
  };

  const saveImage = ({ imageUrl }: TopicImageValues) =>
    update(
      { cover_image_url: imageUrl },
      "Topic image updated successfully!",
      "Failed to update topic image",
    );

  const saveDetails = ({ name, description }: TopicDetailsValues) =>
    update(
      { name, slug: slugify(name), description },
      "Topic details updated successfully!",
      "Failed to update topic details. The topic name might already exist.",
    );

  const confirmDelete = async () => {
    if (!deletingTopic) return;
    setError("");
    try {
      await removeTopic.mutateAsync(deletingTopic.id);
      flash("Topic deleted successfully!");
    } catch (err) {
      const msg = (err as Error).message || "";
      fail(
        /foreign key|violates|referenced/.test(msg)
          ? "Cannot delete this topic because it has associated questions. Please delete the questions first."
          : `Failed to delete topic: ${msg || "It may have associated questions that must be removed first."}`,
      );
    }
    setDeletingTopic(null);
  };

  const toggleFeatured = async (t: Topic) => {
    setError("");
    try {
      await updateTopic.mutateAsync({ id: t.id, patch: { is_featured: !t.is_featured } });
      flash(`Topic ${!t.is_featured ? "featured" : "unfeatured"} successfully!`);
    } catch {
      fail("Failed to update featured status");
    }
  };

  if (isPending) {
    return (
      <div className="mx-auto w-full max-w-page">
        <p role="status" className="sr-only">
          Loading topics...
        </p>
        <div aria-hidden="true" className="flex flex-col gap-6">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={cn(
                ADMIN_CARD,
                "flex flex-col items-start gap-4 p-4 sm:p-6 md:flex-row md:gap-6",
              )}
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
      {error && <ErrorBanner message={error} onDismiss={dismiss} />}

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
              className={cn(
                ADMIN_CARD,
                "flex flex-col items-start gap-4 p-4 sm:p-6 md:flex-row md:gap-6",
              )}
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
                    detailsForm.reset({ name: t.name || "", description: t.description || "" });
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
                    imageForm.reset({ imageUrl: t.cover_image_url || "" });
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
        <Form {...imageForm}>
          <FormDialog
            title="Update cover image"
            description={`Topic: ${editing.topic.name}`}
            busy={updating}
            busyLabel="Updating..."
            submitLabel="Update image"
            submitDisabled={!imageUrl.trim()}
            onClose={closeEdit}
            onSubmit={imageForm.handleSubmit(saveImage)}
          >
            <FormField
              control={imageForm.control}
              name="imageUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cover image URL</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="url"
                      onChange={(e) => {
                        field.onChange(e);
                        setPreviewOk(true);
                      }}
                      placeholder="https://example.com/image.jpg"
                    />
                  </FormControl>
                  <FormDescription>
                    Recommended size: 800x400px. Use high-quality images from Unsplash or similar.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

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
        </Form>
      )}

      {editing?.mode === "details" && (
        <Form {...detailsForm}>
          <FormDialog
            title="Edit topic details"
            description="Update topic name and description"
            busy={updating}
            busyLabel="Updating..."
            submitLabel="Update details"
            submitDisabled={!name.trim() || !description.trim()}
            onClose={closeEdit}
            onSubmit={detailsForm.handleSubmit(saveDetails)}
          >
            <FormField
              control={detailsForm.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Topic name *</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="e.g., Food & Recipe Ideas" maxLength={100} />
                  </FormControl>
                  <FormDescription>{name.length}/100 characters</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={detailsForm.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description *</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Describe what this topic is about..."
                      rows={5}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </FormDialog>
        </Form>
      )}

      {deletingTopic && (
        <ConfirmDialog
          title="Delete topic?"
          busy={removeTopic.isPending}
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
