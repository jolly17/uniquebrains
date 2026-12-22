import { Outlet } from "react-router-dom";

import { SiteFooter } from "@/partials/SiteFooter";
import { SiteHeader } from "@/partials/SiteHeader";
import FeedbackButton from "./FeedbackButton";

// pages bring their own width: PageField bands are full-bleed, working pages use PageContainer
export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col bg-background font-sans text-foreground">
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>

      <SiteHeader />

      <main id="main-content" className="w-full flex-1">
        <Outlet />
      </main>

      <aside aria-label="Feedback">
        <FeedbackButton />
      </aside>
      <SiteFooter />
    </div>
  );
}
