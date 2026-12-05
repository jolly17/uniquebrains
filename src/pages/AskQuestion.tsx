import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState, type ChangeEvent } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";

import CommunityForm from "@/components/CommunityForm";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { ERROR_BOX, BTN_LIP } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { createQuestion, getTopicBySlug } from "@/services/communityService";

type Topic = { id: string; name: string; slug: string };

const schema = z.object({
  title: z.string().trim().min(1, "Please enter a question").max(300),
  anonymous: z.boolean(),
});
type Values = z.infer<typeof schema>;

const PLACEHOLDERS: Record<string, string> = {
  "food-recipes": "e.g., What are some easy lunch ideas for picky eaters?",
  "traveling-tips": "e.g., How do you handle airport security with a sensory-sensitive child?",
  "school-suggestions": "e.g., What accommodations helped your child succeed in school?",
  "book-club": "e.g., Looking for books about autism for 8-year-olds, any recommendations?",
  "unfiltered-parenting": "e.g., How do you deal with meltdowns in public places?",
  "sensory-needs": "e.g., My son has this rash on his skin, what could it be?",
};

async function uploadImage(userId: string, file: File) {
  const path = `community/${userId}-${Date.now()}.${file.name.split(".").pop()}`;
  const { error } = await supabase.storage.from("course-materials").upload(path, file);
  if (error) throw new Error("Failed to upload image");
  return supabase.storage.from("course-materials").getPublicUrl(path).data.publicUrl;
}

export default function AskQuestion() {
  const { slug = "" } = useParams();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [topic, setTopic] = useState<Topic | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", anonymous: false },
  });
  const submitting = form.formState.isSubmitting;

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/login", { state: { from: `/community/${slug}/ask` } });
      return;
    }
    let live = true;
    getTopicBySlug(slug)
      .then((t) => live && setTopic(t))
      .catch((err) => {
        console.error("Error fetching topic:", err);
        if (live) setError("Failed to load topic");
      })
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [slug, user, authLoading, navigate]);

  const pickImage = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return void toast.error("Please select an image file");
    if (file.size > 5 * 1024 * 1024) return void toast.error("Image size must be less than 5MB");
    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImageFile(null);
    setPreview(null);
  };

  const submit = async (values: Values) => {
    if (!user || !topic) return;

    setError("");
    try {
      let imageUrl = null;
      if (imageFile) {
        setUploading(true);
        imageUrl = await uploadImage(user.id, imageFile);
        setUploading(false);
      }

      const question = await createQuestion({
        topic_id: topic.id,
        author_id: user.id,
        title: values.title,
        image_url: imageUrl,
        is_anonymous: values.anonymous,
      });
      navigate(`/community/${slug}/question/${question.id}`);
    } catch (err) {
      console.error("Error creating question:", err);
      setError("Failed to create question. Please try again.");
      setUploading(false);
    }
  };

  if (loading) return <Skeleton className="h-64 max-w-[44rem] rounded-xl" />;

  if (error && !topic) {
    return (
      <div className="flex flex-col items-start gap-4">
        <div className={ERROR_BOX}>{error}</div>
        <Button asChild variant="outline" size="lg" className={cn(BTN_LIP.outline, BTN_LIP.lg)}>
          <Link to="/community">Back to Community</Link>
        </Button>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} noValidate>
        <CommunityForm
          back={{ to: `/community/${slug}`, label: `Back to ${topic?.name}` }}
          title="Ask a Question"
          subtitle={`Share your question with the ${topic?.name} community`}
          error={error}
          cancelTo={`/community/${slug}`}
          submitLabel={
            uploading ? "Uploading Image..." : submitting ? "Posting..." : "Post Question"
          }
          submitDisabled={submitting || uploading}
        >
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Your Question *</FormLabel>
                <FormControl>
                  <Input
                    maxLength={300}
                    placeholder={
                      topic
                        ? (PLACEHOLDERS[topic.slug] ?? `Ask your question about ${topic.name}...`)
                        : "Ask your question here..."
                    }
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  Ask your question in one clear sentence ({field.value.length}/300)
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="anonymous"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center gap-3">
                <FormControl>
                  <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
                <FormLabel className="font-semibold">
                  Post anonymously (your name will not be shown publicly)
                </FormLabel>
              </FormItem>
            )}
          />

          <FormItem>
            <FormLabel htmlFor="image">Add Image (optional)</FormLabel>
            <Input id="image" type="file" accept="image/*" onChange={pickImage} />
            <FormDescription>
              Upload an image to help illustrate your question (max 5MB)
            </FormDescription>
            {preview && (
              <div className="mt-2 flex flex-col items-start gap-3">
                <img
                  src={preview}
                  alt="Preview"
                  className="max-h-[300px] max-w-full rounded-xl border-[1.5px] border-(--line) object-cover"
                />
                <Button
                  type="button"
                  variant="destructive"
                  onClick={removeImage}
                  className={BTN_LIP.destructive}
                >
                  Remove
                </Button>
              </div>
            )}
          </FormItem>
        </CommunityForm>
      </form>
    </Form>
  );
}
