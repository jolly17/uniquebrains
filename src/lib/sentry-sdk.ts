// named re-exports so the lazy chunk can still tree shake
export {
  addBreadcrumb,
  browserTracingIntegration,
  captureException,
  init,
  setUser,
} from "@sentry/react";
