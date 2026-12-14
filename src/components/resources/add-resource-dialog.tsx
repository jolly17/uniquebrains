import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";

import { useAddResource } from "@/apis/resources";
import { FormDialog } from "@/components/common/FormDialog";
import { TextAreaField, TextField } from "@/components/CourseForm";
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
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { FILE_TYPES, resourceSchema, type ResourceValues } from "@/schema/resource";

export function AddResourceDialog({
  courseId,
  onClose,
}: {
  courseId: string;
  onClose: () => void;
}) {
  const add = useAddResource(courseId);
  // link sits outside the file branch of the union, hence not inline
  const blank = { kind: "file" as const, title: "", description: "", link: "" };
  const form = useForm<ResourceValues>({
    resolver: zodResolver(resourceSchema),
    defaultValues: blank,
  });
  const kind = useWatch({ control: form.control, name: "kind" });

  const save = form.handleSubmit((v) => {
    const { title, description } = v;
    add.mutate(
      v.kind === "file"
        ? { title, description, file: v.file }
        : { title, description, link: v.link },
      { onSuccess: onClose },
    );
  });

  return (
    <Form {...form}>
      <FormDialog
        title="Add resource"
        description="Share a file or a link with enrolled students."
        submitLabel="Add resource"
        busyLabel="Adding..."
        busy={add.isPending}
        onClose={onClose}
        onSubmit={save}
      >
        <ToggleGroup
          type="single"
          spacing={2}
          value={kind}
          aria-label="Resource type"
          onValueChange={(next) => {
            if (!next) return;
            form.setValue("kind", next as ResourceValues["kind"]);
            // the file input remounts empty, so forget the old pick
            form.resetField("file");
            form.clearErrors();
          }}
        >
          <ToggleGroupItem value="file" variant="chip">
            File
          </ToggleGroupItem>
          <ToggleGroupItem value="link" variant="chip">
            Link
          </ToggleGroupItem>
        </ToggleGroup>

        {kind === "file" ? (
          <FormField
            key="file"
            control={form.control}
            name="file"
            render={({ field: { ref, name, onBlur, onChange } }) => (
              <FormItem>
                <FormLabel>File</FormLabel>
                <FormControl>
                  <Input
                    ref={ref}
                    name={name}
                    onBlur={onBlur}
                    type="file"
                    accept={FILE_TYPES.join(",")}
                    onChange={(e) => onChange(e.target.files?.[0])}
                    className="h-10"
                  />
                </FormControl>
                <FormDescription>PDF, Word, text, image, audio or video. Max 10MB.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        ) : (
          <TextField key="link" name="link" label="Link" type="url" placeholder="https://" />
        )}

        <TextField name="title" label="Title" />
        <TextAreaField name="description" label="Description (optional)" />
      </FormDialog>
    </Form>
  );
}
