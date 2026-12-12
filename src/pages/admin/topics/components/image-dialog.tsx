import { useState } from "react";
import { useWatch, type UseFormReturn } from "react-hook-form";

import { FormDialog } from "@/components/common/FormDialog";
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
import { cn } from "@/lib/utils";
import type { TopicImageValues } from "@/schema/admin";

export function ImageDialog({
  form,
  topicName,
  busy,
  onClose,
  onSubmit,
}: {
  form: UseFormReturn<TopicImageValues>;
  topicName: string;
  busy: boolean;
  onClose: () => void;
  onSubmit: (values: TopicImageValues) => void;
}) {
  const imageUrl = useWatch({ control: form.control, name: "imageUrl" });
  const [previewOk, setPreviewOk] = useState(true);

  return (
    <Form {...form}>
      <FormDialog
        title="Update cover image"
        description={`Topic: ${topicName}`}
        busy={busy}
        busyLabel="Updating..."
        submitLabel="Update image"
        submitDisabled={!imageUrl.trim()}
        onClose={onClose}
        onSubmit={form.handleSubmit(onSubmit)}
      >
        <FormField
          control={form.control}
          name="imageUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Cover image URL</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  type="url"
                  onChange={(e) => {
                    field.onChange(e);
                    setPreviewOk(true);
                  }}
                  placeholder="https://example.com/image.jpg"
                />
              </FormControl>
              <FormDescription>
                Recommended size: 800x400px. Use high-quality images from Unsplash or similar.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {imageUrl && (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium">Preview</p>
            <img
              src={imageUrl}
              alt="Preview"
              onError={() => setPreviewOk(false)}
              onLoad={() => setPreviewOk(true)}
              className={cn(
                "block max-h-72 w-full rounded-lg border border-border object-cover",
                !previewOk && "hidden",
              )}
            />
          </div>
        )}
      </FormDialog>
    </Form>
  );
}
