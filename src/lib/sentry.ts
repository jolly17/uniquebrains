import * as Sentry from "@sentry/react";

export function initSentry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  const isProd = import.meta.env.PROD;

  if (!dsn) {
    if (!isProd) console.log("ℹ️ Sentry disabled in development");
    else console.warn("⚠️ Sentry DSN not configured");
    return;
  }

  Sentry.init({
    dsn,
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration({ maskAllText: true, blockAllMedia: true }),
    ],
    tracesSampleRate: 0.1,
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0,
    environment: import.meta.env.MODE,
    release: import.meta.env.VITE_APP_VERSION || "1.0.0",
    // keep auth headers and tokens out of reports
    beforeSend(event) {
      if (event.request) {
        delete event.request.cookies;
        if (event.request.headers) {
          delete event.request.headers.Authorization;
          delete event.request.headers.authorization;
        }
      }
      if (event.request?.url) {
        try {
          const url = new URL(event.request.url);
          url.searchParams.delete("token");
          url.searchParams.delete("apikey");
          event.request.url = url.toString();
        } catch {
          // not a valid url, leave it
        }
      }
      return event;
    },
    ignoreErrors: [
      "top.GLOBALS",
      "chrome-extension://",
      "moz-extension://",
      "ResizeObserver loop limit exceeded",
      "ResizeObserver loop completed with undelivered notifications",
      "NetworkError",
      "Failed to fetch",
      "Load failed",
      "Non-Error promise rejection captured",
    ],
  });
  console.log("✅ Sentry initialized");
}

export function setSentryUser(user: { id: string; email?: string; role?: string } | null) {
  Sentry.setUser(user ? { id: user.id, email: user.email, role: user.role } : null);
}

export function addBreadcrumb(breadcrumb: Sentry.Breadcrumb) {
  Sentry.addBreadcrumb(breadcrumb);
}
