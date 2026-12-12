import { useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { MessageSquare } from "lucide-react";
import { useForm } from "react-hook-form";

import {
  useAdminBanner,
  useAdminTopics,
  useDeleteAdminTopic,
  useUpdateAdminTopic,
} from "@/apis/admin";
import { ErrorBanner, PageHeader, SuccessBanner } from "@/components/admin/AdminUI";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import {
  topicDetailsSchema,
  topicImageSchema,
  type TopicDetailsValues,
  type TopicImageValues,
} from "@/schema/admin";
import type { Topic } from "@/services/adminTopicService";

import { DetailsDialog } from "./components/details-dialog";
import { ImageDialog } from "./components/image-dialog";
import { TopicCard } from "./components/topic-card";
import { TopicsSkeleton } from "./components/topics-skeleton";
import { slugify } from "./utils";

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
  const [deletingTopic, setDeletingTopic] = useState<Topic | null>(null);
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
    return <TopicsSkeleton />;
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
            <TopicCard
              key={t.id}
              topic={t}
              onEditDetails={() => {
                setEditing({ topic: t, mode: "details" });
                detailsForm.reset({ name: t.name || "", description: t.description || "" });
              }}
              onEditImage={() => {
                setEditing({ topic: t, mode: "image" });
                imageForm.reset({ imageUrl: t.cover_image_url || "" });
              }}
              onToggleFeatured={() => toggleFeatured(t)}
              onDelete={() => {
                setDeletingTopic(t);
                setError("");
              }}
            />
          ))}
        </div>
      )}

      {editing?.mode === "image" && (
        <ImageDialog
          form={imageForm}
          topicName={editing.topic.name}
          busy={updating}
          onClose={closeEdit}
          onSubmit={saveImage}
        />
      )}

      {editing?.mode === "details" && (
        <DetailsDialog
          form={detailsForm}
          busy={updating}
          onClose={closeEdit}
          onSubmit={saveDetails}
        />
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
