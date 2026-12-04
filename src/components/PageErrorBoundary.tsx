import { Component, type ErrorInfo, type ReactNode } from "react";
import * as Sentry from "@sentry/react";

import { cn } from "@/lib/utils";

export function ErrorDetails({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <details
      className={cn(
        "mt-6 rounded-md border border-[#ddd] bg-[#f5f5f5] p-3 text-left [&_pre]:mt-2 [&_pre]:overflow-x-auto [&_pre]:rounded-sm [&_pre]:bg-white [&_pre]:p-3 [&_pre]:text-[0.85rem] [&_pre]:text-[#d32f2f] [&_summary]:mb-2 [&_summary]:cursor-pointer [&_summary]:font-semibold [&_summary]:text-[#667eea]",
        className,
      )}
    >
      <summary>Error Details (Dev Only)</summary>
      {children}
    </details>
  );
}

type Props = { pageName: string; children: ReactNode };

const BTN =
  "cursor-pointer rounded-md border-none px-5 py-2.5 text-[0.95rem] font-medium transition-all duration-200";

export default class PageErrorBoundary extends Component<Props, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`PageErrorBoundary (${this.props.pageName}) caught an error:`, error, info);
    Sentry.captureException(error, {
      tags: { errorBoundary: "page", page: this.props.pageName },
      contexts: { react: { componentStack: info.componentStack } },
    });
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="flex min-h-[60vh] items-center justify-center px-5 py-10">
        <div className="max-w-[500px] rounded-xl bg-white p-10 text-center shadow-[0_4px_20px_rgba(0,0,0,0.1)] dark:bg-[#1f2937]">
          <h2 className="mb-4 text-[1.5rem] font-bold text-[#333] dark:text-[#f9fafb]">
            😕 Failed to load {this.props.pageName}
          </h2>
          <p className="mb-6 text-[1rem] text-[#666] dark:text-[#9ca3af]">
            Something went wrong. We've been notified.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => this.setState({ error: null })}
              className={`${BTN} bg-[#667eea] text-white hover:-translate-y-0.5 hover:bg-[#5568d3]`}
            >
              Try Again
            </button>
            <button
              type="button"
              onClick={() => window.history.back()}
              className={`${BTN} bg-[#e0e0e0] text-[#333] hover:bg-[#d0d0d0]`}
            >
              Go Back
            </button>
          </div>
          {import.meta.env.DEV && (
            <ErrorDetails>
              <pre>{error.toString()}</pre>
            </ErrorDetails>
          )}
        </div>
      </div>
    );
  }
}
