import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import * as Sentry from "@sentry/react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function ErrorDetails({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <details
      className={cn(
        "mt-6 rounded-lg border bg-muted p-3 text-left [&_pre]:mt-2 [&_pre]:overflow-x-auto [&_pre]:rounded-sm [&_pre]:bg-background [&_pre]:p-3 [&_pre]:text-[0.85rem] [&_summary]:mb-2 [&_summary]:cursor-pointer [&_summary]:font-semibold [&_summary]:text-primary",
        className,
      )}
    >
      <summary>Error details (dev only)</summary>
      {children}
    </details>
  );
}

type Props = { pageName: string; children: ReactNode };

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
        <Card className="w-full max-w-lg text-center">
          <CardHeader className="items-center">
            <AlertTriangle className="size-9 text-destructive" aria-hidden="true" />
            <CardTitle>Failed to load {this.props.pageName}</CardTitle>
            <CardDescription>
              Something went wrong. We've been notified.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap justify-center gap-3">
              <Button type="button" onClick={() => this.setState({ error: null })}>
                Try again
              </Button>
              <Button
                type="button"
                onClick={() => window.history.back()}
                variant="outline"
              >
                Go back
              </Button>
            </div>
            {import.meta.env.DEV && (
              <ErrorDetails>
                <pre>{error.toString()}</pre>
              </ErrorDetails>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }
}
