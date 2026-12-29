import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { captureException } from "@/lib/sentry";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorDetails } from "./PageErrorBoundary";

type State = { error: Error | null; info: ErrorInfo | null };

export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null, info: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error, info);
    captureException(error, {
      contexts: { react: { componentStack: info.componentStack } },
      tags: { errorBoundary: "global" },
    });
    this.setState({ info });
  }

  render() {
    const { error, info } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-5">
        <Card className="w-full max-w-xl text-center">
          <CardHeader className="items-center">
            <AlertTriangle className="size-10 text-destructive" aria-hidden="true" />
            <CardTitle>Something went wrong</CardTitle>
            <CardDescription>
              We've been notified and are looking into it.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap justify-center gap-3">
              <Button type="button" onClick={() => window.location.reload()}>
                Reload page
              </Button>
              <Button
                type="button"
                onClick={() => (window.location.href = "/")}
                variant="outline"
              >
                Go to home
              </Button>
            </div>
            {import.meta.env.DEV && (
              <ErrorDetails className="mt-8 p-4 [&_summary]:mb-3">
                <pre>{error.toString()}</pre>
                {info && <pre>{info.componentStack}</pre>}
              </ErrorDetails>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }
}
