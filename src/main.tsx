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

initSentry();
initAnalytics();
initConsent();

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

createRoot(rootElement).render(app);
