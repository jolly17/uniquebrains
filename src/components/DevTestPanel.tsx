import type { ReactNode } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { NOTE, SHEET, BTN_LIP } from "@/lib/styles";
import { cn } from "@/lib/utils";

export type TestStatus = "success" | "error" | "warning" | "info";
export type TestResult = { test: string; result: string; status?: TestStatus; timestamp: string };

const STATUS_TEXT: Record<TestStatus, string> = {
  success: "text-(--color-success)",
  error: "text-(--danger)",
  warning: "text-(--ink)",
  info: "text-(--muted-ink)",
};

// shared shell for the dev-only /test-* pages
export default function DevTestPanel({
  title,
  runLabel,
  runningLabel,
  loading,
  onRun,
  onClear,
  user,
  error,
  results,
  resultsTitle,
  resultsClass,
  info,
}: {
  title: string;
  runLabel: string;
  runningLabel: string;
  loading: boolean;
  onRun: () => void;
  onClear: () => void;
  user: { email?: string; user_metadata?: { role?: string } };
  error: string;
  results: TestResult[];
  resultsTitle: string;
  resultsClass: string;
  info: ReactNode;
}) {
  return (
    <div className={cn(SHEET, "flex flex-col gap-4 p-5")}>
      <h3 className="m-0">{title}</h3>
      <p className="m-0 text-(--muted-ink)">
        User: {user.email} (Role: {user.user_metadata?.role || "Unknown"})
      </p>

      <div className="flex items-center gap-2">
        <Button
          size="sm"
          className={cn(BTN_LIP.default, BTN_LIP.sm)}
          onClick={onRun}
          disabled={loading}
        >
          {loading ? runningLabel : runLabel}
        </Button>
        <Button
          size="sm"
          variant="outline"
          className={cn(BTN_LIP.outline, BTN_LIP.sm)}
          onClick={onClear}
        >
          Clear results
        </Button>
      </div>

      {error && (
        <Alert variant="destructive" className="border-0">
          <AlertDescription>Error: {error}</AlertDescription>
        </Alert>
      )}

      {results.length > 0 && (
        <div
          className={cn("overflow-y-auto rounded-[0.875rem] bg-(--surface-2) p-4", resultsClass)}
        >
          <h4 className="m-0 mb-2">{resultsTitle}</h4>
          {results.map((r, i) => (
            <div key={i} className="border-b border-(--line) px-2 py-2 font-mono text-[0.875rem]">
              <span className="text-(--muted-ink)">[{r.timestamp}]</span>{" "}
              <strong className={r.status && STATUS_TEXT[r.status]}>{r.test}:</strong>{" "}
              <span className={r.status && STATUS_TEXT[r.status]}>{r.result}</span>
            </div>
          ))}
        </div>
      )}

      <div
        className={cn(
          NOTE,
          "text-[0.9375rem] [&_h4]:m-0 [&_h4]:mb-2 [&_p]:m-0 [&_p]:mt-2 [&_ul]:m-0 [&_ul]:pl-5",
        )}
      >
        {info}
      </div>
    </div>
  );
}

export function LoginPrompt({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className={cn(SHEET, "flex flex-col gap-2 p-5")}>
      <h3 className="m-0">{title}</h3>
      <p className="m-0 text-(--muted-ink)">{children}</p>
    </div>
  );
}
