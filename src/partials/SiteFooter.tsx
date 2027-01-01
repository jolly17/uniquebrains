import { Link } from "react-router-dom";

import { BrainAvatar } from "@/components/BrainAvatar";
import { PRESETS } from "@/lib/brainAvatar";
import { showCookieSettings } from "@/lib/consent";
import { cn } from "cn";

type FooterLink = { label: string; to?: string; href?: string };

const COLUMNS: { heading: string; links: FooterLink[] }[] = [
  {
    heading: "Explore",
    links: [
      { to: "/community", label: "Community" },
      { to: "/care", label: "Care journey" },
      { to: "/courses", label: "Courses" },
      { to: "/content", label: "Content and resources" },
    ],
  },
  {
    heading: "For members",
    links: [
      { to: "/benefits", label: "Benefits and discounts" },
      { to: "/professionals", label: "For professionals" },
      {
        href: "mailto:hello@uniquebrains.org?subject=I would like to volunteer",
        label: "Volunteer",
      },
    ],
  },
  {
    heading: "Trust",
    links: [
      { to: "/about", label: "Our story" },
      { to: "/verification", label: "How verification works" },
      { to: "/privacy-policy", label: "Privacy policy" },
      { to: "/terms-of-service", label: "Terms of service" },
    ],
  },
];

const CROWD_KEYS = PRESETS.slice(0, 10);

const LINK =
  "inline-flex min-h-9 items-center text-base text-inherit opacity-85 underline-offset-4 transition-opacity hover:underline hover:opacity-100 pointer-coarse:min-h-11";

export function SiteFooter() {
  return (
    <footer className="[--ring:#ffc65c] calm:[--ring:var(--foreground)] focus-mode:[--ring:var(--foreground)] bg-[#12332b] text-[#f7faf9] dark:border-t dark:border-border dark:bg-[#090e0d] dark:text-[#edf3f0] calm:border-t-2 calm:border-border calm:bg-card calm:text-foreground focus-mode:border-t-2 focus-mode:border-border focus-mode:bg-card focus-mode:text-foreground">
      <div className="mx-auto max-w-page px-6 py-14 md:px-12 md:py-16">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          <div className="flex flex-col items-start gap-5">
            <Link to="/" className="flex items-center gap-3" aria-label="UniqueBrains home">
              <img src="/Uniquebrains-mascot.png" alt="" className="h-11 w-auto" />
              <img
                src="/uniquebrains-wordmark.png"
                alt="UniqueBrains"
                className="h-5 w-auto brightness-0 invert calm:brightness-100 calm:invert-0 dark:calm:brightness-0 dark:calm:invert focus-mode:brightness-100 focus-mode:invert-0 dark:focus-mode:brightness-0 dark:focus-mode:invert"
              />
            </Link>

            <p className="max-w-[34ch] text-lg leading-relaxed opacity-90">
              Where every brain learns differently.
            </p>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
              <a
                href="https://www.instagram.com/ouruniquebrains"
                target="_blank"
                rel="noreferrer"
                className={LINK}
              >
                Instagram
              </a>
              <a href="mailto:hello@uniquebrains.org" className={LINK}>
                Contact
              </a>
              <button
                type="button"
                onClick={showCookieSettings}
                className={cn(LINK, "cursor-pointer bg-transparent")}
              >
                Cookie settings
              </button>
            </div>

            <div className="mt-2 flex flex-col items-start gap-2.5 pt-1">
              <div className="flex flex-wrap items-end -space-x-2.5">
                {CROWD_KEYS.map((key) => (
                  <BrainAvatar
                    key={key}
                    avatarKey={key}
                    size="xs"
                    decorative
                    className="relative transition-transform duration-150 ease-out hover:z-10 hover:-translate-y-2 hover:scale-110 motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:hover:scale-100 calm:transition-none calm:hover:translate-y-0 calm:hover:scale-100"
                  />
                ))}
              </div>
              <span className="text-sm font-medium opacity-80">
                Built with our neurodivergent community
              </span>
            </div>
          </div>

          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-8 sm:grid-cols-3 sm:gap-10"
          >
            {COLUMNS.map((col) => (
              <div key={col.heading} className="flex flex-col gap-3">
                <h2 className="text-sm font-bold opacity-75">
                  {col.heading}
                </h2>
                <ul className="flex flex-col gap-1">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      {l.to ? (
                        <Link to={l.to} className={LINK}>
                          {l.label}
                        </Link>
                      ) : (
                        <a href={l.href} target="_blank" rel="noreferrer" className={LINK}>
                          {l.label}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-12 border-t border-current/15 pt-6 text-sm opacity-75">
          &copy; {new Date().getFullYear()} UniqueBrains. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
