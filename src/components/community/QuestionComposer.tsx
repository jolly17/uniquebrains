import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, X } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { useCreateQuestion } from "@/apis/community";
import { Button } from "@/components/ui/button";
import { Card, cardVariants } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { TEXT_LINK } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { questionSchema, type QuestionValues } from "@/schema/community";

// collapsed it is one input, expanded it posts a question with optional image
export function QuestionComposer({ topic }: { topic: { id: string; slug: string } }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const create = useCreateQuestion();
  const [open, setOpen] = useState(false);
  const form = useForm<QuestionValues>({
    resolver: zodResolver(questionSchema),
    defaultValues: { title: "", anonymous: false, image: null },
  });
  const [title, image] = useWatch({ control: form.control, name: ["title", "image"] });

  const expand = () => {
    if (user) return setOpen(true);
    const url = `/community/${topic.slug}/ask`;
    sessionStorage.setItem("redirectAfterLogin", url);
    navigate("/login", { state: { from: url } });
  };

  const pick = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return void toast.error("Please select an image file");
    if (file.size > 5 * 1024 * 1024) return void toast.error("Image size must be less than 5MB");
    form.setValue("image", file);
  };

  const submit = ({ title, anonymous, image }: QuestionValues) => {
    if (!user) return;
    create.mutate(
      {
        topic_id: topic.id,
        author_id: user.id,
        title,
        is_anonymous: anonymous,
        imageFile: image,
      },
      {
        onSuccess: (q) => navigate(`/community/${topic.slug}/question/${q.id}`),
        onError: () => toast.error("Failed to create question. Please try again."),
      },
    );
  };

  if (!open) {
    return (
      <Input
        readOnly
        aria-label="Ask other parents something"
        placeholder="Ask other parents something..."
        onClick={expand}
        onFocus={expand}
        className={cn(
          cardVariants({ variant: "panel" }),
          "h-14 cursor-text px-5 text-base md:text-base",
        )}
      />
    );
  }

  return (
    <Form {...form}>
      <Card variant="panel" asChild className="space-y-4 p-5">
        <form onSubmit={form.handleSubmit(submit)}>
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <Textarea
                    {...field}
                    autoFocus
                    required
                    rows={4}
                    maxLength={300}
                    aria-label="Your question"
                    placeholder="e.g., How do you deal with meltdowns in public places?"
                    className="text-base md:text-base"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {image && (
            <div className="flex items-center gap-3 text-base">
              <img
                src={URL.createObjectURL(image)}
                alt=""
                className="size-16 rounded-xl object-cover"
              />
              <span className="min-w-0 flex-1 truncate">{image.name}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Remove image"
                onClick={() => form.setValue("image", null)}
              >
                <X />
              </Button>
            </div>
          )}
          <FormField
            control={form.control}
            name="anonymous"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="gap-3 text-base font-normal">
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
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Label className={cn(TEXT_LINK, "cursor-pointer gap-2 text-base")}>
              <ImagePlus className="size-5" />
              Add image (optional)
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => pick(e.target.files?.[0])}
              />
            </Label>
            <div className="flex items-center gap-5">
              <Button
                type="button"
                variant="text"
                className="text-base"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                isLoading={create.isPending}
                disabled={!title.trim()}
                size="pill"
              >
                {create.isPending ? "Posting..." : "Post question"}
              </Button>
            </div>
          </div>
        </form>
      </Card>
    </Form>
  );
}
