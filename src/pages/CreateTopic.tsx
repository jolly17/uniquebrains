import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";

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

const schema = z.object({
  name: z.string().trim().min(1, "Enter a topic name").max(100),
  description: z.string().trim().min(1, "Add a short description"),
});
type Values = z.infer<typeof schema>;

export default function CreateTopic() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", description: "" },
  });
  const submitting = form.formState.isSubmitting;

  useEffect(() => {
    if (!user) navigate("/login", { state: { from: "/community/create-topic" } });
  }, [user, navigate]);

  const submit = async (values: Values) => {
    if (!user?.id) return setError("You must be logged in to create a topic");
    if (!UUID.test(user.id)) {
      console.error("Invalid user ID format:", user.id);
      return setError("Invalid user session. Please log out and log back in.");
    }

    setError("");
    try {
      const topic = await createTopic({
        name: values.name,
        slug: toSlug(values.name),
        description: values.description,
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
    }
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(submit, () => setError("Please fill in all required fields"))}
        noValidate
      >
        <CommunityForm
          back={{ to: "/community", label: "Back to Community" }}
          title="Create New Topic"
          subtitle="Start a new conversation topic for the community"
          error={error}
          cancelTo="/community"
          submitLabel={submitting ? "Creating..." : "Create Topic"}
          submitDisabled={submitting}
        >
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Topic Name *</FormLabel>
                <FormControl>
                  <Input
                    placeholder="e.g., Sensory-Friendly Activities"
                    maxLength={100}
                    {...field}
                  />
                </FormControl>
                <FormDescription>{field.value.length}/100</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description *</FormLabel>
                <FormControl>
                  <Textarea
                    rows={6}
                    placeholder="Describe what this topic is about and what kind of questions or discussions it should include."
                    className="min-h-40"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </CommunityForm>
      </form>
    </Form>
  );
}
