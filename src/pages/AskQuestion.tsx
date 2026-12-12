import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { useCreateQuestion, useTopic, useUploadQuestionImage } from "@/apis/community";
import CommunityForm from "@/components/CommunityForm";
import { toast } from "sonner";

import { FormField } from "@/components/common/FormField";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { CARD } from "@/lib/styles";
import { cn } from "@/lib/utils";

const PLACEHOLDERS: Record<string, string> = {
  "food-recipes": "e.g., What are some easy lunch ideas for picky eaters?",
  "traveling-tips": "e.g., How do you handle airport security with a sensory-sensitive child?",
  "school-suggestions": "e.g., What accommodations helped your child succeed in school?",
  "book-club": "e.g., Looking for books about autism for 8-year-olds, any recommendations?",
  "unfiltered-parenting": "e.g., How do you deal with meltdowns in public places?",
  "sensory-needs": "e.g., My son has this rash on his skin, what could it be?",
};

const PAGE = "mx-auto min-h-screen max-w-page px-4 py-8 sm:px-6 md:px-12";

export default function AskQuestion() {
  const { slug = "" } = useParams();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { data: topic, isError, isPending } = useTopic(slug);
  const upload = useUploadQuestionImage();
  const create = useCreateQuestion();
  const uploading = upload.isPending;
  const submitting = uploading || create.isPending;
  const [formError, setFormError] = useState("");
  const [title, setTitle] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const imageInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (authLoading || user) return;
    navigate("/login", { state: { from: `/community/${slug}/ask` } });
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

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    upload.reset();
    create.reset();
    if (!title.trim()) return setFormError("Please enter a question");
    if (!user || !topic) return;

    setFormError("");
    try {
      const image_url = imageFile
        ? await upload.mutateAsync({ userId: user.id, file: imageFile })
        : null;
      const question = await create.mutateAsync({
        topic_id: topic.id,
        author_id: user.id,
        title: title.trim(),
        image_url,
        is_anonymous: anonymous,
      });
      navigate(`/community/${slug}/question/${question.id}`);
    } catch (err) {
      console.error("Error creating question:", err);
    }
  };

  const error =
    formError ||
    (upload.isError || create.isError ? "Failed to create question. Please try again." : "");

  if (authLoading || !user || isPending) {
    return (
      <div className={PAGE}>
        <p role="status" className="sr-only">
          Loading...
        </p>
        <div aria-hidden="true" className="mx-auto max-w-[800px]">
          <Skeleton className="mb-3 h-9 w-64" />
          <Skeleton className="mb-8 h-5 w-96 max-w-full" />
          <div className={cn(CARD, "space-y-4 p-6 md:p-10")}>
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-40 w-full" />
            <Skeleton className="ml-auto h-11 w-40" />
          </div>
        </div>
      </div>
    );
  }

  if (isError && !topic) {
    return (
      <div className={PAGE}>
        <div className={cn(CARD, "mx-auto flex max-w-2xl flex-col items-start gap-4 p-6")}>
          <p role="alert" className="text-destructive">
            Failed to load topic
          </p>
          <Button asChild variant="outline">
            <Link to="/community">Back to Community</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <CommunityForm
      back={{ to: `/community/${slug}`, label: `Back to ${topic?.name}` }}
      title="Ask a question"
      subtitle={`Share your question with the ${topic?.name} community`}
      error={error}
      onSubmit={submit}
      cancelTo={`/community/${slug}`}
      submitLabel={uploading ? "Uploading image..." : submitting ? "Posting..." : "Post question"}
      submitDisabled={submitting}
    >
      <FormField
        id="title"
        label="Your question *"
        hint={`${title.length}/300. Ask your question in one clear sentence`}
      >
        <Input
          id="title"
          name="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={
            topic
              ? (PLACEHOLDERS[topic.slug] ?? `Ask your question about ${topic.name}...`)
              : "Ask your question here..."
          }
          maxLength={300}
          required
          className="h-12"
        />
      </FormField>

      <Label
        htmlFor="anonymous"
        className="mt-5 cursor-pointer rounded-xl border border-border p-3"
      >
        <Checkbox
          id="anonymous"
          checked={anonymous}
          onCheckedChange={(v) => setAnonymous(v === true)}
        />
        Post anonymously (your name will not be shown publicly)
      </Label>

      <div className="mt-5 flex flex-col items-start gap-2">
        <Label htmlFor="image">Add image (optional)</Label>
        <input
          ref={imageInput}
          type="file"
          id="image"
          accept="image/*"
          onChange={pickImage}
          hidden
        />
        <Button type="button" variant="outline" onClick={() => imageInput.current?.click()}>
          📷 Choose image
        </Button>
        <p className="text-sm text-muted-foreground">
          Upload an image to help illustrate your question (max 5MB)
        </p>

        {preview && (
          <div className="relative my-4 w-full">
            <img
              src={preview}
              alt="Preview"
              className="max-h-[300px] w-full max-w-full rounded-2xl border border-border object-cover"
            />
            <Button
              type="button"
              onClick={removeImage}
              variant="destructive"
              size="sm"
              className="absolute top-2 right-2"
            >
              Remove image
            </Button>
          </div>
        )}
      </div>
    </CommunityForm>
  );
}
