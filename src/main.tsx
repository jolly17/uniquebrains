import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App";
import "leaflet/dist/leaflet.css";
// before app.css so our chat rules win ties, the chat page itself loads lazily
import "@chatscope/chat-ui-kit-styles/dist/default/styles.min.css";
import "./app.css";
import { initSentry } from "./lib/sentry";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./components/theme-provider";

initSentry();

if (import.meta.env.DEV) {
  import("./utils/makeAdmin");
}

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("#root element not found");

const app = (
  <StrictMode>
    <ErrorBoundary>
      <ThemeProvider storageKey="uniquebrains-theme">
        <App />
      </ThemeProvider>
    </ErrorBoundary>
  </StrictMode>
);

// react-snap prerendered pages need hydrating
if (rootElement.hasChildNodes()) {
  hydrateRoot(rootElement, app);
} else {
  createRoot(rootElement).render(app);
}
