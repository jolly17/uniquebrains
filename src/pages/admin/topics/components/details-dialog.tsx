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
import { Textarea } from "@/components/ui/textarea";
import type { TopicDetailsValues } from "@/schema/admin";

export function DetailsDialog({
  form,
  busy,
  onClose,
  onSubmit,
}: {
  form: UseFormReturn<TopicDetailsValues>;
  busy: boolean;
  onClose: () => void;
  onSubmit: (values: TopicDetailsValues) => void;
}) {
  const [name, description] = useWatch({ control: form.control, name: ["name", "description"] });

  return (
    <Form {...form}>
      <FormDialog
        title="Edit topic details"
        description="Update topic name and description"
        busy={busy}
        busyLabel="Updating..."
        submitLabel="Update details"
        submitDisabled={!name.trim() || !description.trim()}
        onClose={onClose}
        onSubmit={form.handleSubmit(onSubmit)}
      >
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Topic name *</FormLabel>
              <FormControl>
                <Input {...field} placeholder="e.g., Food & Recipe Ideas" maxLength={100} />
              </FormControl>
              <FormDescription>{name.length}/100 characters</FormDescription>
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
                <Textarea {...field} placeholder="Describe what this topic is about..." rows={5} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </FormDialog>
    </Form>
  );
}
