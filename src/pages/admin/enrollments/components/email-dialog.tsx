import { useWatch, type UseFormReturn } from "react-hook-form";

import { FormDialog } from "@/components/common/FormDialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { BulkEmailValues } from "@/schema/admin";

import { INFO } from "../constants";

export function EmailDialog({
  form,
  course,
  recipients,
  busy,
  onClose,
  onSubmit,
}: {
  form: UseFormReturn<BulkEmailValues>;
  course: string;
  recipients: number;
  busy: boolean;
  onClose: () => void;
  onSubmit: (values: BulkEmailValues) => void;
}) {
  const [subject, message] = useWatch({ control: form.control, name: ["subject", "message"] });

  return (
    <Form {...form}>
      <FormDialog
        title="Email all students"
        busy={busy}
        busyLabel="Sending..."
        submitLabel="Send email"
        submitDisabled={!subject.trim() || !message.trim()}
        onClose={onClose}
        onSubmit={form.handleSubmit(onSubmit)}
      >
        <div className={INFO}>
          <strong>Course:</strong> {course}
          <br />
          <strong>Recipients:</strong> {recipients} students
        </div>
        <FormField
          control={form.control}
          name="subject"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Subject</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Enter email subject" disabled={busy} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="message"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Message</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  placeholder="Enter your message to students..."
                  rows={8}
                  disabled={busy}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </FormDialog>
    </Form>
  );
}
