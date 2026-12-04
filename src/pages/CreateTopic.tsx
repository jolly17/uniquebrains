import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import CommunityForm from "@/components/CommunityForm";
import { useAuth } from "@/context/AuthContext";
import { CHAR_COUNT, FIELD, FORM_GROUP, FORM_LABEL } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { createTopic } from "@/services/communityService";

const DEFAULT_COVER_IMAGE = "https://uniquebrains.org/uniquebrains-logo.png.png";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const toSlug = (name: string) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

export default function CreateTopic() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (!user) navigate("/login", { state: { from: "/community/create-topic" } });
  }, [user, navigate]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !description.trim()) return setError("Please fill in all required fields");
    if (!user?.id) return setError("You must be logged in to create a topic");
    if (!UUID.test(user.id)) {
      console.error("Invalid user ID format:", user.id);
      return setError("Invalid user session. Please log out and log back in.");
    }

    setSubmitting(true);
    setError("");
    try {
      const topic = await createTopic({
        name: name.trim(),
        slug: toSlug(name),
        description: description.trim(),
        cover_image_url: DEFAULT_COVER_IMAGE,
        created_by: user.id,
        is_featured: false,
      });
      navigate(`/community/${topic.slug}`);
    } catch (err) {
      console.error("Error creating topic:", err);
      setError(
        (err as Error).message || "Failed to create topic. The topic name might already exist.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CommunityForm
      back={{ to: "/community", label: "Back to Community" }}
      title="Create New Topic"
      subtitle="Start a new conversation topic for the community"
      error={error}
      onSubmit={submit}
      cancelTo="/community"
      submitLabel={submitting ? "Creating..." : "Create Topic"}
      submitDisabled={submitting}
    >
      <div className={FORM_GROUP}>
        <label htmlFor="name" className={FORM_LABEL}>
          Topic Name *
        </label>
        <input
          type="text"
          id="name"
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g., Sensory-Friendly Activities"
          maxLength={100}
          required
          className={cn(FIELD, "px-4 py-3 text-[15px]")}
        />
        <span className={CHAR_COUNT}>{name.length}/100</span>
      </div>

      <div className={FORM_GROUP}>
        <label htmlFor="description" className={FORM_LABEL}>
          Description *
        </label>
        <textarea
          id="description"
          name="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe what this topic is about and what kind of questions or discussions it should include."
          rows={6}
          required
          className={cn(FIELD, "min-h-[200px] resize-y px-4 py-3 text-[15px]")}
        />
      </div>
    </CommunityForm>
  );
}
