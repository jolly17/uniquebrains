import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type TestStatus = "success" | "error" | "warning" | "info";
export type TestResult = { test: string; result: string; status?: TestStatus; timestamp: string };

const STATUS_TEXT: Record<TestStatus, string> = {
  success: "text-[#10b981]",
  error: "text-[#ef4444]",
  warning: "text-[#f59e0b]",
  info: "text-[#6b7280]",
};

const BTN = "rounded-lg border-none px-6 py-3 text-white";

// shared shell for the dev-only /test-* pages
export default function DevTestPanel({
  title,
  border,
  button,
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
  infoClass,
}: {
  title: string;
  border: string;
  button: string;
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
  infoClass: string;
}) {
  return (
    <div className={cn("m-4 rounded-lg border-2 p-8", border)}>
      <h3>{title}</h3>
      <p>
        User: {user.email} (Role: {user.user_metadata?.role || "Unknown"})
      </p>

      <div className="mb-4">
        <button
          type="button"
          onClick={onRun}
          disabled={loading}
          className={cn(BTN, "mr-2", loading ? "bg-[#9ca3af]" : button)}
        >
          {loading ? runningLabel : runLabel}
        </button>
        <button type="button" onClick={onClear} className={cn(BTN, "bg-[#6b7280]")}>
          Clear Results
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-[#fecaca] bg-[#fee2e2] p-4 text-[#dc2626]">
          <strong>Error:</strong> {error}
        </div>
      )}

      {results.length > 0 && (
        <div
          className={cn(
            "overflow-y-auto rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-4",
            resultsClass,
          )}
        >
          <h4>{resultsTitle}</h4>
          {results.map((r, i) => (
            <div key={i} className="border-b border-[#e2e8f0] p-2 font-mono text-[0.875rem]">
              <span className="text-[#6b7280]">[{r.timestamp}]</span>{" "}
              <strong className={r.status && STATUS_TEXT[r.status]}>{r.test}:</strong>{" "}
              <span className={r.status && STATUS_TEXT[r.status]}>{r.result}</span>
            </div>
          ))}
        </div>
      )}

      <div className={cn("mt-4 rounded-lg border p-4 text-[0.875rem]", infoClass)}>{info}</div>
    </div>
  );
}

export function LoginPrompt({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="m-4 rounded-lg border-2 border-[#f59e0b] p-8">
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
