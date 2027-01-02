import "@fontsource-variable/atkinson-hyperlegible-next";
import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "leaflet/dist/leaflet.css";
import "react-leaflet-cluster/dist/assets/MarkerCluster.css";
import "react-leaflet-cluster/dist/assets/MarkerCluster.Default.css";
import "vanilla-cookieconsent/dist/cookieconsent.css";
import "./app.css";
import { initConsent } from "./lib/consent";
import { initSentry } from "./lib/sentry";
import ErrorBoundary from "./components/ErrorBoundary";
import { SensoryProvider } from "./components/sensory-provider";
import { ThemeProvider } from "./components/theme-provider";
import { queryClient } from "./configs/query-client";
import { initAnalytics } from "./utils/analytics";

// a deploy removes the old page files, so a tab left open has to reload once
window.addEventListener("vite:preloadError", (e) => {
  if (Date.now() - Number(sessionStorage.getItem("reloadedAt")) < 10_000) return;
  e.preventDefault();
  sessionStorage.setItem("reloadedAt", String(Date.now()));
  window.location.reload();
});

// the prerender build runs this in headless Chrome, so no reports, analytics or banner there
const snapshotting = navigator.userAgent.includes("ReactSnap");
if (!snapshotting) {
  initSentry();
  initAnalytics();
  initConsent();
} else {
  (window as unknown as { __queryClient: unknown }).__queryClient = queryClient;
}

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("#root element not found");

const app = (
  <StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider storageKey="uniquebrains-theme">
          <SensoryProvider>
            <App />
          </SensoryProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>
);

// prerendered pages carry their query cache, so the first render has data and does not flash a skeleton
type Saved = { key: unknown[]; data: unknown; partial?: boolean };
const saved = (window as unknown as { __RQ__?: Saved[] }).__RQ__;
saved?.forEach((q) => {
  // partial data is only the rows on screen. show it, then fetch the rest
  if (q.partial && window.location.search) return;
  queryClient.setQueryData(q.key, q.data, q.partial ? { updatedAt: 0 } : undefined);
});

// a plain render swaps the html in place. hydrating threw a text mismatch (#418) on every page
document.querySelectorAll("script[data-seo]").forEach((el) => el.remove());
createRoot(rootElement).render(app);
