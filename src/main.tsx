import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "leaflet/dist/leaflet.css";
import "./app.css";
import { initSentry } from "./lib/sentry";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./components/theme-provider";

initSentry();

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

createRoot(rootElement).render(app);
