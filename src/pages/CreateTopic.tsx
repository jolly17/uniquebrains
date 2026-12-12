import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router-dom";

import { useCreateTopic } from "@/apis/community";
import CommunityForm from "@/components/CommunityForm";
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
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { topicSchema, type TopicValues } from "@/schema/community";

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
  const form = useForm<TopicValues>({
    resolver: zodResolver(topicSchema),
    defaultValues: { name: "", description: "" },
  });
  const name = useWatch({ control: form.control, name: "name" });

  useEffect(() => {
    if (!user) navigate("/login", { state: { from: "/community/create-topic" } });
  }, [user, navigate]);

  const submit = ({ name, description }: TopicValues) => {
    create.reset();
    if (!user?.id) return setFormError("You must be logged in to create a topic");
    if (!UUID.test(user.id)) {
      console.error("Invalid user ID format:", user.id);
      return setFormError("Invalid user session. Please log out and log back in.");
    }

    setFormError("");
    create.mutate(
      {
        name,
        slug: toSlug(name),
        description,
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
    <Form {...form}>
      <CommunityForm
        back={{ to: "/community", label: "Back to Community" }}
        title="Create a new topic"
        subtitle="Start a new conversation topic for the community"
        error={error}
        onSubmit={form.handleSubmit(submit)}
        cancelTo="/community"
        submitLabel={create.isPending ? "Creating..." : "Create topic"}
        isSubmitting={create.isPending}
      >
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Topic name *</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  placeholder="e.g., Sensory-Friendly Activities"
                  maxLength={100}
                  required
                />
              </FormControl>
              <FormDescription>{name.length}/100</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem className="mt-5">
              <FormLabel>Description *</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  placeholder="Describe what this topic is about and what kind of questions or discussions it should include."
                  rows={6}
                  required
                  className="min-h-48"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </CommunityForm>
    </Form>
  );
}
