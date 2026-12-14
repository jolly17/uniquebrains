import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";

import { useCreateQuestion, useTopic } from "@/apis/community";
import { PhotoPicker } from "@/components/community/PhotoPicker";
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
import { Card } from "@/components/ui/card";
import { questionSchema, type QuestionValues } from "@/schema/community";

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
  const create = useCreateQuestion();
  const form = useForm<QuestionValues>({
    resolver: zodResolver(questionSchema),
    defaultValues: { title: "", anonymous: false, image: null },
  });
  const title = useWatch({ control: form.control, name: "title" });
  useEffect(() => {
    if (authLoading || user) return;
    navigate("/login", { state: { from: `/community/${slug}/ask` } });
  }, [slug, user, authLoading, navigate]);

  const submit = async ({ title, anonymous, image }: QuestionValues) => {
    create.reset();
    if (!user || !topic) return;

    try {
      const question = await create.mutateAsync({
        topic_id: topic.id,
        author_id: user.id,
        title,
        imageFile: image,
        is_anonymous: anonymous,
      });
      navigate(`/community/${slug}/question/${question.id}`);
    } catch (err) {
      console.error("Error creating question:", err);
    }
  };

  const error = create.isError ? "Failed to create question. Please try again." : "";

  if (authLoading || !user || isPending) {
    return (
      <div className={PAGE}>
        <p role="status" className="sr-only">
          Loading...
        </p>
        <div aria-hidden="true" className="mx-auto max-w-[800px]">
          <Skeleton className="mb-3 h-9 w-64" />
          <Skeleton className="mb-8 h-5 w-96 max-w-full" />
          <Card variant="panel" className="space-y-4 p-6 md:p-10">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-40 w-full" />
            <Skeleton className="ml-auto h-11 w-40" />
          </Card>
        </div>
      </div>
    );
  }

  if (isError && !topic) {
    return (
      <div className={PAGE}>
        <Card variant="panel" className="mx-auto flex max-w-2xl flex-col items-start gap-4 p-6">
          <p role="alert" className="text-destructive">
            Failed to load topic
          </p>
          <Button asChild variant="outline">
            <Link to="/community">Back to Community</Link>
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <Form {...form}>
      <CommunityForm
        back={{ to: `/community/${slug}`, label: `Back to ${topic?.name}` }}
        title="Ask a question"
        subtitle={`Share your question with the ${topic?.name} community`}
        error={error}
        onSubmit={form.handleSubmit(submit)}
        cancelTo={`/community/${slug}`}
        submitLabel={create.isPending ? "Posting..." : "Post question"}
        isSubmitting={create.isPending}
      >
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Your question *</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  placeholder={
                    topic
                      ? (PLACEHOLDERS[topic.slug] ?? `Ask your question about ${topic.name}...`)
                      : "Ask your question here..."
                  }
                  maxLength={300}
                  required
                  className="h-12"
                />
              </FormControl>
              <FormDescription>
                {title.length}/300. Ask your question in one clear sentence
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="anonymous"
          render={({ field }) => (
            <FormItem className="mt-5">
              <FormLabel className="cursor-pointer rounded-xl border border-border p-3">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={(v) => field.onChange(v === true)}
                  />
                </FormControl>
                Post anonymously (your name will not be shown publicly)
              </FormLabel>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="image"
          render={({ field }) => (
            <FormItem className="mt-5">
              <PhotoPicker value={field.value} onChange={field.onChange} />
              <FormMessage />
            </FormItem>
          )}
        />
      </CommunityForm>
    </Form>
  );
}
