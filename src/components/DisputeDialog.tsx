import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { useSubmitDispute } from "@/apis/professional";
import { FormDialog } from "@/components/common/FormDialog";
import { Alert } from "@/components/ui/alert";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { disputeSchema, type DisputeValues } from "@/schema/professional";

export default function DisputeDialog({
  resourceId,
  resourceName,
  userId,
  onClose,
}: {
  resourceId: string;
  resourceName: string;
  userId: string;
  onClose: () => void;
}) {
  const form = useForm<DisputeValues>({
    resolver: zodResolver(disputeSchema),
    defaultValues: { message: "" },
  });
  const dispute = useSubmitDispute(resourceId, userId);

  const submit = form.handleSubmit((values) => dispute.mutate(values, { onSuccess: onClose }));

  return (
    <FormDialog
      title="Dispute this claim"
      description={`Tell us why the claim on ${resourceName} looks wrong. An admin reviews every dispute.`}
      submitLabel="Send"
      busyLabel="Sending..."
      busy={dispute.isPending}
      onClose={onClose}
      onSubmit={submit}
    >
      <Form {...form}>
        <FormField
          control={form.control}
          name="message"
          render={({ field }) => (
            <FormItem>
              <FormLabel>What is wrong?</FormLabel>
              <FormControl>
                <Textarea rows={4} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {dispute.error && (
          <Alert variant="destructive" className="p-3 text-sm">
            Could not send this. You may have an open dispute already.
          </Alert>
        )}
      </Form>
    </FormDialog>
  );
}
