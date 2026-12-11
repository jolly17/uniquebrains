import { Outlet } from "react-router-dom";

import { SiteFooter } from "@/partials/SiteFooter";
import { SiteHeader } from "@/partials/SiteHeader";
import { cn } from "@/lib/utils";
import FeedbackButton from "./FeedbackButton";

// wide pages bring their own full-bleed bands; the rest still get the old centred container
export default function Layout({ wide = false }: { wide?: boolean }) {
  return (
    <div className="flex min-h-screen flex-col bg-background font-sans text-foreground">
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>

      <SiteHeader />

      <main
        id="main-content"
        className={cn("w-full flex-1", !wide && "mx-auto max-w-page p-8 max-md:p-4 md:max-lg:p-6")}
      >
        <Outlet />
      </main>

      <FeedbackButton />
      <SiteFooter />
    </div>
  );
}
