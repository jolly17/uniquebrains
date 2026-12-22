import { Link } from "react-router-dom";

import { showCookieSettings } from "@/lib/consent";
import { SECTIONS } from "@/lib/sections";
import { cn } from "cn";

type FooterLink = { label: string; to?: string; href?: string };
const LINKS: FooterLink[] = [
  // the sections that are not one of the three home choices: content and benefits
  ...SECTIONS.filter((s) => !s.home).map((s) => ({ to: s.path, label: s.footerLabel ?? s.label })),
  { to: "/professionals", label: "For professionals" },
  { to: "/privacy-policy", label: "Privacy policy" },
  { to: "/terms-of-service", label: "Terms of service" },
  { href: "mailto:hello@uniquebrains.org", label: "Contact us" },
  {
    href: "mailto:hello@uniquebrains.org?subject=I would like to volunteer",
    label: "Volunteer your time",
  },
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
        <button type="button" onClick={showCookieSettings} className={cn(LINK, "bg-transparent p-0 font-normal")}>
          Cookie settings
        </button>
      </nav>
    </footer>
  );
}
