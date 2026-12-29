import type { Breadcrumb, captureException as capture } from "@sentry/react";

type Sdk = typeof import("./sentry-sdk");

let sdk: Sdk | undefined;
// calls made while the sdk is still downloading, only set when sentry is on
let queue: ((s: Sdk) => void)[] | undefined;

function run(call: (s: Sdk) => void) {
  if (sdk) call(sdk);
  else queue?.push(call);
}

export function captureException(...args: Parameters<typeof capture>) {
  run((s) => s.captureException(...args));
}

export function initSentry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  const isProd = import.meta.env.PROD;

  if (!dsn) {
    if (!isProd) console.log("ℹ️ Sentry disabled in development");
    else console.warn("⚠️ Sentry DSN not configured");
    return;
  }

  // hold on to errors until the sdk arrives, its own handlers take over after that
  queue = [];
  const onError = (e: ErrorEvent) => captureException(e.error ?? e.message);
  const onRejection = (e: PromiseRejectionEvent) => captureException(e.reason);
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);
  const stopListening = () => {
    window.removeEventListener("error", onError);
    window.removeEventListener("unhandledrejection", onRejection);
  };

  import("./sentry-sdk")
    .then((s) => {
      stopListening();
      s.init({
        dsn,
        // no session replay, it would record people who never agreed to it
        integrations: [s.browserTracingIntegration()],
        tracesSampleRate: 0.1,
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
      sdk = s;
      queue?.forEach((call) => call(s));
      queue = undefined;
      console.log("✅ Sentry initialized");
    })
    .catch(() => {
      stopListening();
      queue = undefined;
    });
}

export function setSentryUser(user: { id: string; role?: string } | null) {
  run((s) => s.setUser(user ? { id: user.id, role: user.role } : null));
}

export function addBreadcrumb(breadcrumb: Breadcrumb) {
  run((s) => s.addBreadcrumb(breadcrumb));
}
