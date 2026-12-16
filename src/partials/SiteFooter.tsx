import { Link } from "react-router-dom";

import { showCookieSettings } from "@/lib/consent";
import { cn } from "@/lib/utils";

const LINKS = [
  { to: "/content", label: "Content and resources" },
  { to: "/privacy-policy", label: "Privacy policy" },
  { to: "/terms-of-service", label: "Terms of service" },
  { href: "mailto:hello@uniquebrains.org", label: "Contact us" },
  { href: "https://www.instagram.com/ouruniquebrains", label: "Follow us on Instagram" },
];

const LINK = "inline-flex min-h-11 items-center underline underline-offset-4 hover:decoration-2";

export function SiteFooter() {
  return (
    <footer className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-6 px-6 py-10 md:px-12">
      <div className="flex items-center gap-5">
        <img src="/uniquebrains-logo.png.png" alt="UniqueBrains" loading="lazy" className="h-20 w-auto" />
        <p>&copy; 2025 UniqueBrains. Where every brain learns differently.</p>
      </div>
      <nav aria-label="Footer" className="flex flex-wrap gap-x-5">
        {LINKS.map((l) =>
          l.to ? (
            <Link key={l.label} to={l.to} className={LINK}>
              {l.label}
            </Link>
          ) : (
            <a key={l.label} href={l.href} className={LINK} target="_blank" rel="noreferrer">
              {l.label}
            </a>
          ),
        )}
        <button type="button" onClick={showCookieSettings} className={cn(LINK, "bg-transparent")}>
          Cookie settings
        </button>
      </nav>
    </footer>
  );
}
