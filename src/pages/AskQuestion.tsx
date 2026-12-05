import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import CommunityForm from "@/components/CommunityForm";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import {
  BTN_SECONDARY,
  CHAR_COUNT,
  CHECK_LABEL,
  CHECK_TEXT,
  ERROR_BOX,
  FIELD,
  FORM_GROUP,
  FORM_HINT,
  FORM_LABEL,
} from "@/lib/styles";
import { cn } from "@/lib/utils";
import { createQuestion, getTopicBySlug } from "@/services/communityService";

type Topic = { id: string; name: string; slug: string };

const PLACEHOLDERS: Record<string, string> = {
  "food-recipes": "e.g., What are some easy lunch ideas for picky eaters?",
  "traveling-tips": "e.g., How do you handle airport security with a sensory-sensitive child?",
  "school-suggestions": "e.g., What accommodations helped your child succeed in school?",
  "book-club": "e.g., Looking for books about autism for 8-year-olds, any recommendations?",
  "unfiltered-parenting": "e.g., How do you deal with meltdowns in public places?",
  "sensory-needs": "e.g., My son has this rash on his skin, what could it be?",
};

const PAGE = "min-h-screen bg-[#f8f9fa] px-5 py-10 dark:bg-[#111827] max-md:px-4 max-md:py-5";

export default function AskQuestion() {
  const { slug = "" } = useParams();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [topic, setTopic] = useState<Topic | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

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
    if (!file.type.startsWith("image/")) return alert("Please select an image file");
    if (file.size > 5 * 1024 * 1024) return alert("Image size must be less than 5MB");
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
    if (!title.trim()) return setError("Please enter a question");
    if (!user || !topic) return;

    setSubmitting(true);
    setError("");
    try {
      let imageUrl = null;
      if (imageFile) {
        setUploading(true);
        const path = `community/${user.id}-${Date.now()}.${imageFile.name.split(".").pop()}`;
        const { error: uploadError } = await supabase.storage
          .from("course-materials")
          .upload(path, imageFile);
        if (uploadError) throw new Error("Failed to upload image");
        imageUrl = supabase.storage.from("course-materials").getPublicUrl(path).data.publicUrl;
        setUploading(false);
      }

      const question = await createQuestion({
        topic_id: topic.id,
        author_id: user.id,
        title: title.trim(),
        image_url: imageUrl,
        is_anonymous: anonymous,
      });
      navigate(`/community/${slug}/question/${question.id}`);
    } catch (err) {
      console.error("Error creating question:", err);
      setError("Failed to create question. Please try again.");
      setUploading(false);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className={PAGE}>
        <p role="status" className="sr-only">
          Loading...
        </p>
        <div aria-hidden="true" className="mx-auto max-w-[800px]">
          <Skeleton className="mb-3 h-9 w-64" />
          <Skeleton className="mb-8 h-5 w-96 max-w-full" />
          <div className="space-y-4 rounded-2xl bg-white p-10 shadow-[0_4px_20px_rgba(0,0,0,0.08)] max-md:p-6 dark:bg-[#1f2937]">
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

  if (error && !topic) {
    return (
      <div className={PAGE}>
        <div className={ERROR_BOX}>{error}</div>
        <Link to="/community" className={BTN_SECONDARY}>
          Back to Community
        </Link>
      </div>
    );
  }

  return (
    <CommunityForm
      back={{ to: `/community/${slug}`, label: `Back to ${topic?.name}` }}
      title="Ask a Question"
      subtitle={`Share your question with the ${topic?.name} community`}
      error={error}
      onSubmit={submit}
      cancelTo={`/community/${slug}`}
      submitLabel={uploading ? "Uploading Image..." : submitting ? "Posting..." : "Post Question"}
      submitDisabled={submitting || uploading}
    >
      <div className={FORM_GROUP}>
        <label htmlFor="title" className={FORM_LABEL}>
          Your Question *
        </label>
        <input
          type="text"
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
          className={cn(FIELD, "px-4 py-3 text-[15px]")}
        />
        <span className={CHAR_COUNT}>{title.length}/300</span>
        <span className={FORM_HINT}>Ask your question in one clear sentence</span>
      </div>

      <div className={FORM_GROUP}>
        <label className={CHECK_LABEL}>
          <input
            type="checkbox"
            name="isAnonymous"
            checked={anonymous}
            onChange={(e) => setAnonymous(e.target.checked)}
            className="mr-2 size-5 cursor-pointer"
          />
          <span className={CHECK_TEXT}>
            Post anonymously (your name will not be shown publicly)
          </span>
        </label>
      </div>

      <div className={FORM_GROUP}>
        <label htmlFor="image" className={FORM_LABEL}>
          Add Image (optional)
        </label>
        <input type="file" id="image" accept="image/*" onChange={pickImage} hidden />
        <label
          htmlFor="image"
          className="my-2 block cursor-pointer rounded-lg border-2 border-dashed border-[#ccc] bg-[#f0f0f0] px-5 py-2.5 text-[15.2px] leading-[1.6] font-medium text-[#374151] transition-all duration-200 hover:border-[#667eea] hover:bg-[#e8e8e8] hover:text-[#667eea] dark:border-[#4b5563] dark:bg-[#374151] dark:text-[#e5e7eb] dark:hover:bg-[#4b5563]"
        >
          📷 Choose Image
        </label>
        <span className={FORM_HINT}>
          Upload an image to help illustrate your question (max 5MB)
        </span>

        {preview && (
          <div className="relative my-6">
            <img
              src={preview}
              alt="Preview"
              className="max-h-[300px] w-full max-w-full rounded-lg border border-[#e5e7eb] object-cover shadow-[0_4px_12px_rgba(0,0,0,0.1)] dark:border-[#374151]"
            />
            <button
              type="button"
              onClick={removeImage}
              className="absolute top-2 right-2 rounded-md bg-white/95 px-3 py-1.5 text-[12px] font-semibold text-[#e74c3c] shadow-[0_2px_8px_rgba(0,0,0,0.2)] transition-all duration-200 hover:bg-[#e74c3c] hover:text-white"
            >
              ✕ Remove
            </button>
          </div>
        )}
      </div>
    </CommunityForm>
  );
}
