import { Menu } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";

import { useHasPublicProfile } from "@/apis/publicProfile";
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
import { cn } from "cn";
import { trackEvent } from "@/utils/analytics";

const navLink = ({ isActive }: { isActive: boolean }) =>
  cn(
    "relative w-fit py-2 text-lg font-bold no-underline pointer-coarse:py-2.5 after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:origin-left after:rounded-full after:bg-current after:transition-transform after:duration-150 after:ease-[cubic-bezier(0.4,0,0.2,1)] calm:after:transition-none focus-mode:after:transition-none",
    isActive ? "after:scale-x-100" : "after:scale-x-0 hover:after:scale-x-100",
  );

export function BrandLink() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="UniqueBrains home">
      <img src="/Uniquebrains-mascot.png" alt="" className="h-11 w-auto" />
      <img src="/uniquebrains-wordmark.png" alt="UniqueBrains" className="h-4 w-auto sm:h-6 xl:h-5" />
    </Link>
  );
}

export function SiteHeader() {
  const { user, profile, logout } = useAuth();
  // same rule as the profile page, so the link never leads to "This profile is private"
  const hasPublicProfile = useHasPublicProfile(user?.id, profile);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // open only for the page it was opened on, so any navigation closes it
  const [openOn, setOpenOn] = useState<string | null>(null);

  const links = [
    // only the three home choices. content and benefits are in the footer
    ...SECTIONS.filter((s) => s.home).map((s) => ({ to: s.path, label: s.label })),
    ...(profile?.role === "admin" ? [{ to: "/admin", label: "Admin" }] : []),
  ];

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const account = user ? (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" size="pill" className="min-w-20 border border-border">
          <span className="max-w-28 truncate">
            {profile?.first_name || profile?.full_name?.split(" ")[0] || "Account"}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {/* everything else lives in the dashboard */}
        {hasPublicProfile && (
          <DropdownMenuItem asChild>
            <Link to={`/profile/${user.id}`}>My profile</Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem asChild>
          <Link to="/dashboard">Dashboard</Link>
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
          <Link to="/professional/apply">Create a listing</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={handleLogout}>Log out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ) : (
    <div className="flex items-center gap-3">
      <Button asChild variant="outline" size="pill">
        <Link to="/login">Sign in</Link>
      </Button>
      <Button asChild size="pill">
        <Link to="/register">Join free</Link>
      </Button>
    </div>
  );

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background">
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
          <div className="ml-auto flex items-center gap-2 xl:hidden">
            <NotificationBell />
            {!user && (
              <Button asChild size="pill" className="h-9 px-4 text-sm max-[381px]:hidden">
                <Link to="/register">Join free</Link>
              </Button>
            )}
            <Sheet open={openOn === pathname} onOpenChange={(o) => setOpenOn(o ? pathname : null)}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="xl:hidden" aria-label="Open menu">
                  <Menu className="size-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="gap-6 px-6 pt-12 pb-8">
                <SheetTitle className="sr-only">Menu</SheetTitle>
                <nav aria-label="Main" className="flex flex-col items-start gap-1">
                  {links.map((l) => (
                    <NavLink
                      key={l.to}
                      to={l.to}
                      className={({ isActive }) =>
                        cn(navLink({ isActive }), "w-full py-2.5 text-lg")
                      }
                    >
                      {l.label}
                    </NavLink>
                  ))}
                </nav>
                <div className="flex flex-col items-start gap-5 border-t border-border pt-5">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-muted-foreground">Reading mode</p>
                    <div className="flex flex-wrap items-center gap-3">
                      <ModeToggle />
                      <SensoryToggle />
                    </div>
                  </div>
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
