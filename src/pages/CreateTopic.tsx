import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import { useCreateTopic } from "@/apis/community";
import CommunityForm from "@/components/CommunityForm";
import { FormField } from "@/components/common/FormField";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";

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
  const create = useCreateTopic();
  const [formError, setFormError] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (!user) navigate("/login", { state: { from: "/community/create-topic" } });
  }, [user, navigate]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    create.reset();
    if (!name.trim() || !description.trim())
      return setFormError("Please fill in all required fields");
    if (!user?.id) return setFormError("You must be logged in to create a topic");
    if (!UUID.test(user.id)) {
      console.error("Invalid user ID format:", user.id);
      return setFormError("Invalid user session. Please log out and log back in.");
    }

    setFormError("");
    create.mutate(
      {
        name: name.trim(),
        slug: toSlug(name),
        description: description.trim(),
        cover_image_url: DEFAULT_COVER_IMAGE,
        created_by: user.id,
        is_featured: false,
      },
      {
        onSuccess: (topic) => navigate(`/community/${topic.slug}`),
        onError: (err) => console.error("Error creating topic:", err),
      },
    );
  };

  const error =
    formError ||
    (create.error
      ? create.error.message || "Failed to create topic. The topic name might already exist."
      : "");

  return (
    <CommunityForm
      back={{ to: "/community", label: "Back to Community" }}
      title="Create a new topic"
      subtitle="Start a new conversation topic for the community"
      error={error}
      onSubmit={submit}
      cancelTo="/community"
      submitLabel={create.isPending ? "Creating..." : "Create topic"}
      submitDisabled={create.isPending}
    >
      <FormField id="name" label="Topic name *" hint={`${name.length}/100`}>
        <Input
          id="name"
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g., Sensory-Friendly Activities"
          maxLength={100}
          required
        />
      </FormField>

      <FormField id="description" label="Description *" className="mt-5">
        <Textarea
          id="description"
          name="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe what this topic is about and what kind of questions or discussions it should include."
          rows={6}
          required
          className="min-h-48"
        />
      </FormField>
    </CommunityForm>
  );
}
