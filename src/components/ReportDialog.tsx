import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { useSubmitReport } from "@/apis/reports";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { REPORT_REASONS, reportSchema, type ReportKind, type ReportValues } from "@/schema/report";

export default function ReportDialog({
  kind,
  targetId,
  userId,
  onClose,
}: {
  kind: ReportKind;
  targetId: string;
  userId: string;
  onClose: () => void;
}) {
  const form = useForm<ReportValues>({
    resolver: zodResolver(reportSchema),
    defaultValues: { note: "" },
  });
  const report = useSubmitReport(userId);

  const submit = form.handleSubmit((values) =>
    report.mutate(
      { target: { kind, id: targetId, link: window.location.pathname }, values },
      { onSuccess: onClose },
    ),
  );

  return (
    <FormDialog
      title={`Report this ${kind}`}
      description="An admin reads every report. We will not tell the author who reported it."
      submitLabel="Send report"
      busyLabel="Sending..."
      busy={report.isPending}
      onClose={onClose}
      onSubmit={submit}
    >
      <Form {...form}>
        <FormField
          control={form.control}
          name="reason"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Why are you reporting it?</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger className="h-auto w-full border-2 border-edge py-2 text-base">
                    <SelectValue placeholder="Pick a reason" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {REPORT_REASONS.map((r) => (
                    <SelectItem key={r} value={r} className="text-base">
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="note"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Anything else we should know? (optional)</FormLabel>
              <FormControl>
                <Textarea rows={4} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {report.error && (
          <Alert variant="destructive" className="p-3 text-sm">
            Could not send this. You may have reported it already.
          </Alert>
        )}
      </Form>
    </FormDialog>
  );
}
