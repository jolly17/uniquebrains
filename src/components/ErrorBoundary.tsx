import { Component, type ErrorInfo, type ReactNode } from "react";
import * as Sentry from "@sentry/react";

import { ErrorDetails } from "./PageErrorBoundary";

type State = { error: Error | null; info: ErrorInfo | null };

const BTN =
  "cursor-pointer rounded-md border-none px-6 py-3 text-[1rem] font-medium transition-all duration-200 hover:-translate-y-0.5";

export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null, info: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error, info);
    Sentry.captureException(error, {
      contexts: { react: { componentStack: info.componentStack } },
      tags: { errorBoundary: "global" },
    });
    this.setState({ info });
  }

  render() {
    const { error, info } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-linear-135 from-[#667eea] to-[#764ba2] p-5">
        <div className="max-w-[600px] rounded-xl bg-white p-10 text-center shadow-[0_10px_40px_rgba(0,0,0,0.2)] dark:bg-[#1f2937]">
          <h1 className="mb-4 text-[2rem] font-bold text-[#333] dark:text-[#f9fafb]">
            😕 Oops! Something went wrong
          </h1>
          <p className="mb-8 text-[1.1rem] text-[#666] dark:text-[#9ca3af]">
            We've been notified and are looking into it.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className={`${BTN} bg-[#667eea] text-white hover:bg-[#5568d3] hover:shadow-[0_4px_12px_rgba(102,126,234,0.4)]`}
            >
              Reload Page
            </button>
            <button
              type="button"
              onClick={() => (window.location.href = "/")}
              className={`${BTN} bg-[#e0e0e0] text-[#333] hover:bg-[#d0d0d0]`}
            >
              Go to Home
            </button>
          </div>
          {import.meta.env.DEV && (
            <ErrorDetails className="mt-8 p-4 [&_summary]:mb-3">
              <pre>{error.toString()}</pre>
              {info && <pre>{info.componentStack}</pre>}
            </ErrorDetails>
          )}
        </div>
      </div>
    );
  }
}
