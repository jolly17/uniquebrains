import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";

import { ModeToggle } from "@/components/mode-toggle";
import { useAuth } from "@/context/AuthContext";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/lib/styles";
import { cn } from "@/lib/utils";
import FeedbackButton from "./FeedbackButton";
import Logo from "./Logo";

const NAV_LINKS = [
  { to: "/courses", label: "Courses" },
  { to: "/community", label: "Community" },
  { to: "/content", label: "Content" },
  { to: "/care", label: "Care" },
  { to: "/benefits", label: "Benefits" },
];

const FOOTER_LINKS = [
  { to: "/content", label: "Content & Resources" },
  { to: "/privacy-policy", label: "Privacy Policy" },
  { to: "/terms-of-service", label: "Terms of Service" },
];

const navLink = ({ isActive }: { isActive: boolean }) =>
  cn(
    "flex items-center gap-3 rounded-[0.375rem] border-l-3 border-l-transparent px-6 py-3.5 font-medium text-(--text-secondary) transition-all duration-200 hover:bg-[rgba(79,70,229,0.05)] hover:text-(--primary-color) max-md:min-h-11 max-md:rounded-none max-md:border-b max-md:border-(--border-color) max-md:border-l-transparent max-md:text-[#6b7280]",
    isActive && "bg-[rgba(79,70,229,0.1)]",
  );

const MENU_ICON = {
  open: ["M18 6 6 18", "M6 6l12 12"],
  closed: ["M3 12h18", "M3 6h18", "M3 18h18"],
};

export default function Layout() {
  const { user, profile, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const links =
    profile?.role === "admin" ? [...NAV_LINKS, { to: "/admin", label: "Admin" }] : NAV_LINKS;
  const name = profile && `${profile.first_name} ${profile.last_name}`;
  const close = () => setMenuOpen(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenuOpen(false);
      toggleRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const handleLogout = () => {
    logout();
    navigate("/login");
    close();
  };

  const authLinks = (
    <>
      <Link to="/login" className={BTN_SECONDARY} onClick={close}>
        Login
      </Link>
      <Link to="/register" className={BTN_PRIMARY} onClick={close}>
        Sign Up
      </Link>
    </>
  );

  const userLinks = (
    <>
      <Link to="/profile" className={BTN_SECONDARY} onClick={close}>
        Profile
      </Link>
      <button type="button" onClick={handleLogout} className={BTN_SECONDARY}>
        Logout
      </button>
    </>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>

      <header
        role="banner"
        className="sticky top-0 z-[1300] border-b border-(--border-color) bg-(--background-light) shadow-(--shadow)"
      >
        {/* the tiny gap came from the admin table css, which loaded everywhere */}
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-1 px-8 py-4 max-md:px-4 max-md:py-3 md:max-lg:px-6">
          <Link
            to="/"
            onClick={close}
            className="flex items-center no-underline transition-opacity duration-200 hover:opacity-85"
          >
            <Logo size="medium" />
          </Link>

          <button
            ref={toggleRef}
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            className="hidden cursor-pointer items-center justify-center rounded-(--radius-md) bg-transparent p-2 leading-none text-(--text-primary) transition-colors hover:bg-(--color-gray-100) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-indigo) max-md:flex max-md:min-h-11 max-md:min-w-11"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {MENU_ICON[menuOpen ? "open" : "closed"].map((d) => (
                <path key={d} d={d} />
              ))}
            </svg>
          </button>

          {menuOpen && (
            <div
              aria-hidden="true"
              onClick={close}
              className="fixed inset-0 z-[999] hidden animate-in bg-black/50 duration-200 fade-in-0 max-md:block"
            />
          )}

          <nav
            id="mobile-nav"
            aria-label="Main navigation"
            className={cn(
              "flex flex-1 gap-6 max-md:fixed max-md:top-0 max-md:-left-full max-md:z-[1001] max-md:h-screen max-md:w-[280px] max-md:flex-col max-md:gap-0 max-md:overflow-y-auto max-md:bg-(--background-light) max-md:py-4 max-md:shadow-[2px_0_16px_rgba(0,0,0,0.15)] max-md:transition-[left] max-md:duration-300",
              menuOpen && "max-md:left-0",
            )}
          >
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                data-slot="nav-link"
                className={navLink}
                onClick={close}
              >
                {l.label}
              </NavLink>
            ))}

            <div className="hidden max-md:mt-4 max-md:flex max-md:flex-col max-md:gap-3 max-md:border-t-2 max-md:border-(--border-color) max-md:px-6 max-md:pt-6 max-md:pb-4">
              <ModeToggle />
              {user ? (
                <>
                  <div className="flex flex-col gap-1 pb-3">
                    <span className="font-semibold text-(--text-primary)">{name}</span>
                    <span className="text-[0.875rem] text-(--text-secondary)">
                      ({profile?.role})
                    </span>
                  </div>
                  {userLinks}
                </>
              ) : (
                authLinks
              )}
            </div>
          </nav>

          <div className="flex items-center gap-4 max-md:hidden">
            <ModeToggle />
            {user ? (
              <div className="flex items-center gap-3">
                <span className="font-semibold text-(--text-primary)">{name}</span>
                {userLinks}
              </div>
            ) : (
              authLinks
            )}
          </div>
        </div>
      </header>

      <main
        id="main-content"
        role="main"
        className="mx-auto w-full max-w-[1200px] flex-1 p-8 max-md:p-4 md:max-lg:p-6"
      >
        <Outlet />
      </main>

      <FeedbackButton />

      <footer
        role="contentinfo"
        className="border-t border-(--border-color) bg-(--background-light) p-8 text-(--text-secondary) max-md:px-4 max-md:py-6"
      >
        <div className="mx-auto flex max-w-[1200px] flex-col items-center gap-4 max-md:gap-3">
          <p className="m-0 text-center">
            &copy; 2025 UniqueBrains. Where every brain learns differently.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {FOOTER_LINKS.map((l) => (
              <span key={l.to} className="contents">
                <Link to={l.to} className={FOOTER_LINK}>
                  {l.label}
                </Link>
                <span className="text-[0.9rem] text-(--text-secondary)">•</span>
              </span>
            ))}
            <a href="mailto:hello@uniquebrains.org" className={FOOTER_LINK}>
              Contact Us
            </a>
          </div>
          <div className="flex gap-4">
            <a
              href="https://www.instagram.com/ouruniquebrains"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow us on Instagram"
              className="group flex items-center gap-2 rounded-lg px-4 py-2 text-[0.95rem] font-medium text-(--text-secondary) no-underline transition-all duration-300 hover:-translate-y-0.5 hover:bg-[linear-gradient(135deg,rgba(254,211,115,0.1)_0%,rgba(241,82,69,0.1)_25%,rgba(217,46,127,0.1)_50%,rgba(155,54,183,0.1)_75%,rgba(81,94,207,0.1)_100%)] hover:text-[#E1306C] max-md:px-3 max-md:text-[0.875rem]"
            >
              <InstagramIcon />
              Follow us on Instagram
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

const FOOTER_LINK =
  "text-[0.9rem] text-(--text-secondary) no-underline transition-colors duration-200 hover:text-(--primary-color) hover:underline hover:underline-offset-2";

function InstagramIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5 transition-transform duration-300 group-hover:scale-110 max-md:size-[18px]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="instagram-gradient" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FED373" />
          <stop offset="15%" stopColor="#F15245" />
          <stop offset="35%" stopColor="#D92E7F" />
          <stop offset="65%" stopColor="#9B36B7" />
          <stop offset="100%" stopColor="#515ECF" />
        </linearGradient>
      </defs>
      <path
        fill="url(#instagram-gradient)"
        d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"
      />
    </svg>
  );
}
