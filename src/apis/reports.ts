import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { submitReport } from "@/services/reportService";
import { trackEvent } from "@/utils/analytics";

export function useSubmitReport(userId: string) {
  return useMutation({
    mutationFn: (v: {
      target: Parameters<typeof submitReport>[1];
      values: Parameters<typeof submitReport>[2];
    }) => submitReport(userId, v.target, v.values),
    onSuccess: (_, v) => {
      trackEvent("report_submitted", { kind: v.target.kind });
      toast.success("Thanks, we will take a look.");
    },
  });
}
