import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";

import { PhotoPicker } from "@/components/community/PhotoPicker";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { replySchema, type ReplyValues } from "@/schema/community";

export function ReplyForm({
  label,
  placeholder = "Write a reply...",
  submitLabel = "Post reply",
  rows = 3,
  pending,
  onSubmit,
  onCancel,
}: {
  label: string;
  placeholder?: string;
  submitLabel?: string;
  rows?: number;
  pending?: boolean;
  onSubmit: (values: ReplyValues, reset: () => void) => void;
  onCancel?: () => void;
}) {
  const form = useForm<ReplyValues>({
    resolver: zodResolver(replySchema),
    defaultValues: { content: "", anonymous: false, image: null },
  });
  const content = useWatch({ control: form.control, name: "content" });

  const submit = (values: ReplyValues) => onSubmit(values, () => form.reset());

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-3">
        <FormField
          control={form.control}
          name="content"
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <Textarea
                  {...field}
                  rows={rows}
                  required
                  aria-label={label}
                  placeholder={placeholder}
                  className="bg-card text-base md:text-base"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="image"
          render={({ field }) => (
            <FormItem>
              <PhotoPicker value={field.value} onChange={field.onChange} />
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <FormField
            control={form.control}
            name="anonymous"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="gap-2 text-base font-normal">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={(v) => field.onChange(v === true)}
                    />
                  </FormControl>
                  Post anonymously
                </FormLabel>
              </FormItem>
            )}
          />
          <div className="flex items-center gap-4">
            {onCancel && (
              <Button type="button" variant="text" className="text-base" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button
              type="submit"
              isLoading={pending}
              disabled={!content.trim()}
              size="pill"
              className="py-2"
            >
              {pending ? "Posting..." : submitLabel}
            </Button>
          </div>
        </div>
      </form>
    </Form>
  );
}
