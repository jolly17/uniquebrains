import { useAdminBanner, useAdminReports, useSetReportStatus } from "@/apis/admin";
import { ErrorBanner, PageHeader, SuccessBanner } from "@/components/admin/AdminUI";
import { DataTable } from "@/components/ui/data-table";
import type { Report } from "@/services/reportService";

import { getColumns } from "./columns";

export default function AdminReports() {
  const { data, isPending, error: loadError } = useAdminReports();
  const setStatus = useSetReportStatus();
  const { error, success, setError, flash, dismiss } = useAdminBanner(
    loadError,
    "Failed to load reports",
  );

  const close = (status: "resolved" | "dismissed") => async (report: Report) => {
    try {
      await setStatus.mutateAsync({ id: report.id, status });
      flash(`Report ${status}.`);
    } catch {
      setError("Something went wrong. Try again.");
    }
  };

  const columns = getColumns({ onResolve: close("resolved"), onDismiss: close("dismissed") });

  return (
    <div className="mx-auto w-full max-w-page">
      <PageHeader
        title="Reports"
        subtitle="Answers and questions that people flagged. Remove the post from its page, then resolve."
      />

      {success && <SuccessBanner>{success}</SuccessBanner>}
      {error && <ErrorBanner message={error} onDismiss={dismiss} />}

      <DataTable
        columns={columns}
        data={data ?? []}
        loading={isPending}
        exportFilename="reports"
        filters={[
          {
            key: "status",
            label: "Status",
            options: ["open", "resolved", "dismissed"].map((v) => ({ value: v, label: v })),
          },
        ]}
      />
    </div>
  );
}
