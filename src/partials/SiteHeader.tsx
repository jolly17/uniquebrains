import { Menu } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";

import admissionTickets from "@iconify-icons/fluent-emoji-flat/admission-tickets";
import Emoji from "@/components/Emoji";
import NotificationBell from "@/components/NotificationBell";
import { ModeToggle } from "@/components/mode-toggle";
import { SensoryToggle } from "@/components/sensory-toggle";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/context/AuthContext";
import { SECTIONS } from "@/lib/sections";
import { TAP, TEXT_LINK } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { trackEvent } from "@/utils/analytics";

const navLink = ({ isActive }: { isActive: boolean }) =>
  cn(
    "py-1 text-lg font-bold decoration-[3px] underline-offset-8 hover:underline pointer-coarse:py-2.5",
    isActive && "underline",
  );

export function BrandLink() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="UniqueBrains home">
      <img src="/Uniquebrains-mascot.png" alt="" className="h-11 w-auto" />
      <img src="/uniquebrains-wordmark.png" alt="UniqueBrains" className="h-5 w-auto sm:h-6 xl:h-5" />
    </Link>
  );
}

function BenefitsBanner({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="flex items-center justify-center gap-3 bg-primary px-4 py-2.5 text-center text-sm text-primary-foreground sm:text-base calm:bg-muted calm:text-foreground">
      <Emoji icon={admissionTickets} size={22} className="focus-mode:hidden" />
      <span>Discounts and free carer tickets for disabled people and families.</span>
      <Link to={signedIn ? "/benefits" : "/login"} className={cn(TEXT_LINK, TAP)}>
        {signedIn ? "See them" : "Sign in to see them"}
      </Link>
    </div>
  );
}

export function SiteHeader() {
  const { user, profile, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // open only for the page it was opened on, so any navigation closes it
  const [openOn, setOpenOn] = useState<string | null>(null);

  const links = [
    ...SECTIONS.map((s) => ({ to: s.path, label: s.label })),
    ...(profile?.role === "admin" ? [{ to: "/admin", label: "Admin" }] : []),
  ];

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const account = user ? (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" size="pill" className="min-w-24 border-2 border-edge">
          <span className="max-w-28 truncate">
            {profile?.first_name || profile?.full_name?.split(" ")[0] || "Account"}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link to="/courses/my-courses">My courses</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link
            to="/teach"
            onClick={() => trackEvent("start_teaching_click", { location: "menu" })}
          >
            Teach a course
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/profile">Profile</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/settings/notifications">Notification settings</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={handleLogout}>Log out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ) : (
    <div className="flex items-center gap-4">
      <Link to="/login" className={cn(TEXT_LINK, TAP, "whitespace-nowrap")}>
        Sign in
      </Link>
      <Button asChild size="pill">
        <Link to="/register">Join free</Link>
      </Button>
    </div>
  );

  return (
    <>
      <BenefitsBanner signedIn={!!user} />
      <header className="sticky top-0 z-50 bg-background">
        <div className="mx-auto flex max-w-page items-center gap-3 px-4 py-3 sm:gap-6 sm:px-6 md:px-12 xl:gap-4">
          <BrandLink />

          <nav aria-label="Main" className="hidden flex-1 items-center gap-4 xl:flex">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={navLink}>
                {l.label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto hidden items-center gap-4 xl:flex">
            <ModeToggle />
            <SensoryToggle />
            <NotificationBell />
            {account}
          </div>

          {/* the desktop header needs ~1104px, so the menu stays a sheet up to xl */}
          <div className="ml-auto flex items-center xl:hidden">
            <NotificationBell />
            <Sheet open={openOn === pathname} onOpenChange={(o) => setOpenOn(o ? pathname : null)}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="xl:hidden" aria-label="Open menu">
                  <Menu className="size-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="gap-6 p-6">
                <SheetTitle className="sr-only">Menu</SheetTitle>
                <nav aria-label="Main" className="flex flex-col gap-3">
                  {links.map((l) => (
                    <NavLink key={l.to} to={l.to} className={navLink}>
                      {l.label}
                    </NavLink>
                  ))}
                </nav>
                <div className="flex flex-col items-start gap-5">
                  <SensoryToggle />
                  <ModeToggle />
                  {account}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
    </>
  );
}
