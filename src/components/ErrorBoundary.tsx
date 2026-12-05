import { Component, type ErrorInfo, type ReactNode } from "react";
import * as Sentry from "@sentry/react";

import { Button } from "@/components/ui/button";
import { BTN_LIP } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { ErrorDetails } from "./PageErrorBoundary";

type State = { error: Error | null; info: ErrorInfo | null };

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
      <div className="flex min-h-screen items-center justify-center bg-(--page) p-5">
        <Card className="max-w-[600px] gap-0 rounded-2xl border-(--line) bg-(--surface) p-8">
          <h1 className="mb-4 text-[2rem]">Oops! Something went wrong</h1>
          <p className="mb-8 text-[1.1rem] text-(--muted-ink)">
            We've been notified and are looking into it.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              size="lg"
              onClick={() => window.location.reload()}
              className={cn(BTN_LIP.default, BTN_LIP.lg)}
            >
              Reload Page
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => (window.location.href = "/")}
              className={cn(BTN_LIP.outline, BTN_LIP.lg)}
            >
              Go to Home
            </Button>
          </div>
          {import.meta.env.DEV && (
            <ErrorDetails className="mt-8 p-4 [&_summary]:mb-3">
              <pre>{error.toString()}</pre>
              {info && <pre>{info.componentStack}</pre>}
            </ErrorDetails>
          )}
        </Card>
      </div>
    );
  }
}
