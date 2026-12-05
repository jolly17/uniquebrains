import { SiInstagram } from "@icons-pack/react-simple-icons";
import { List } from "@phosphor-icons/react";
import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";

import { ModeToggle } from "@/components/mode-toggle";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import Wordmark from "@/components/Wordmark";
import Logo from "./Logo";
import { useAuth } from "@/context/AuthContext";
import { BTN_LIP, PRESS } from "@/lib/styles";
import { SECTIONS, sectionFor } from "@/lib/sections";
import { cn } from "@/lib/utils";
import FeedbackButton from "./FeedbackButton";

type NavItem = {
  to: string;
  label: string;
  section?: string;
  icon?: (typeof SECTIONS)[number]["icon"];
};

const NAV_LINKS: NavItem[] = SECTIONS.map((s) => ({
  to: s.to,
  label: s.label,
  section: s.key,
  icon: s.icon,
}));

const FOOTER_LINKS = [
  { to: "/content", label: "Content & Resources" },
  { to: "/privacy-policy", label: "Privacy Policy" },
  { to: "/terms-of-service", label: "Terms of Service" },
];

const navLink = ({ isActive }: { isActive: boolean }) =>
  cn(
    "flex items-center border-b-[3px] px-1 py-2 text-[1.0625rem] font-bold no-underline transition-colors",
    isActive
      ? "border-(--sec) text-(--ink)"
      : "border-transparent text-(--muted-ink) hover:text-(--sec)",
  );

export default function Layout() {
  const { user, profile, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const section = sectionFor(pathname);
  const [menuOpen, setMenuOpen] = useState(false);

  const links: NavItem[] =
    profile?.role === "admin" ? [...NAV_LINKS, { to: "/admin", label: "Admin" }] : NAV_LINKS;
  const name = profile && `${profile.first_name} ${profile.last_name}`;
  const close = () => setMenuOpen(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
    close();
  };

  const authLinks = (
    <>
      <Button asChild variant="ghost" className="h-auto px-4 py-2.5 font-bold text-(--ink)">
        <Link to="/login" onClick={close}>
          Login
        </Link>
      </Button>
      <Button asChild className={BTN_LIP.default}>
        <Link to="/register" onClick={close}>
          Sign Up
        </Link>
      </Button>
    </>
  );

  const userLinks = (
    <>
      <Button asChild variant="outline" className={cn(BTN_LIP.outline, BTN_LIP.sm, "text-(--ink)")}>
        <Link to="/profile" onClick={close}>
          Profile
        </Link>
      </Button>
      <Button
        variant="outline"
        onClick={handleLogout}
        className={cn(BTN_LIP.outline, BTN_LIP.sm, "text-(--ink)")}
      >
        Logout
      </Button>
    </>
  );

  return (
    <div className="flex min-h-screen flex-col" data-section={section}>
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>

      <header role="banner" className="sticky top-0 z-[1300] border-b border-(--line) bg-(--page)">
        <div className="mx-auto flex max-w-[1200px] items-center gap-8 px-8 py-3 max-md:px-4 md:max-lg:px-6">
          <Link
            to="/"
            onClick={close}
            className="flex items-center gap-2.5 text-(--ink) no-underline"
          >
            <Logo size="small" />
          </Link>

          <nav
            aria-label="Main navigation"
            className="flex flex-1 items-stretch gap-7 max-md:hidden"
          >
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                data-section={l.section}
                data-slot="nav-link"
                className={navLink}
              >
                {l.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3 max-md:hidden">
            <ModeToggle />
            {user ? (
              <div className="flex items-center gap-3">
                <span className="font-bold text-(--ink)">{name}</span>
                {userLinks}
              </div>
            ) : (
              authLinks
            )}
          </div>

          <div className="ml-auto hidden items-center gap-1 max-md:flex">
            <ModeToggle />
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Open menu"
                  className="size-11 text-(--ink)"
                >
                  <List size={26} />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[300px] gap-0 bg-(--page) p-0">
                <SheetTitle className="px-5 pt-5 pb-1">Menu</SheetTitle>
                <SheetDescription className="sr-only">Site sections and account</SheetDescription>
                <nav aria-label="Menu" className="flex flex-col gap-3 p-5">
                  {links.map((l) => (
                    <NavLink
                      key={l.to}
                      to={l.to}
                      data-section={l.section}
                      onClick={close}
                      className={cn(PRESS, "flex min-h-14 items-center gap-3 px-4 font-bold")}
                    >
                      {l.icon && (
                        <l.icon
                          weight="duotone"
                          size={26}
                          className="text-(--sec)"
                          aria-hidden="true"
                        />
                      )}
                      {l.label}
                    </NavLink>
                  ))}
                </nav>
                <div className="mt-2 flex flex-col gap-3 border-t border-(--line) p-5">
                  {user ? (
                    <>
                      <span className="font-bold text-(--ink)">{name}</span>
                      {userLinks}
                    </>
                  ) : (
                    authLinks
                  )}
                </div>
              </SheetContent>
            </Sheet>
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
        className="mt-16 overflow-hidden border-t-[1.5px] border-(--line) pt-6 text-(--muted-ink)"
      >
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-8 max-md:px-4 md:max-lg:px-6">
          <p className="m-0">
            &copy; {new Date().getFullYear()} UniqueBrains. Where every brain learns differently.
          </p>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
            {FOOTER_LINKS.map((l) => (
              <Link key={l.to} to={l.to} className={FOOTER_LINK}>
                {l.label}
              </Link>
            ))}
            <a href="mailto:hello@uniquebrains.org" className={FOOTER_LINK}>
              Contact Us
            </a>
            <a
              href="https://www.instagram.com/ouruniquebrains"
              target="_blank"
              rel="noopener noreferrer"
              className={cn(FOOTER_LINK, "inline-flex items-center gap-2")}
            >
              <SiInstagram size={18} color="default" aria-hidden="true" />
              Follow us on Instagram
            </a>
          </nav>
        </div>
        <div
          aria-hidden="true"
          className="@container mx-auto mt-10 mb-[-0.12em] max-w-[1200px] px-8 select-none max-md:px-4 md:max-lg:px-6"
        >
          <Wordmark className="block w-full text-(--line)" />
        </div>
      </footer>
    </div>
  );
}

const FOOTER_LINK = "font-semibold text-(--muted-ink) hover:text-(--ink)";
