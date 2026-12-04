import type { ReactNode } from "react";

import Logo from "@/components/Logo";

export const AUTH_FORM = "flex flex-col gap-5";
export const AUTH_GROUP = "relative mb-4 flex flex-col gap-3 last:mb-0";
export const AUTH_INPUT =
  "w-full rounded-lg border border-(--border-color) px-4 py-3 text-[1rem] font-[inherit] transition-[border-color] duration-200 focus:border-[#667eea] focus:shadow-[0_0_0_3px_rgba(99,102,241,0.1)] focus:outline-none";
// text inputs got a heavier border from the old ask-question css
export const AUTH_TEXT_INPUT = "border-2 border-[#e0e0e0] text-[15px]";
export const AUTH_TITLE =
  "mb-2 text-center text-[1.875rem] font-bold text-(--text-primary) max-md:text-[1.35rem]!";
export const AUTH_SUBTITLE = "mb-8 text-center text-(--text-secondary)";
export const AUTH_LINK = "font-semibold text-(--primary-color)";

export function AuthShell({ logo, children }: { logo?: boolean; children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-linear-135 from-[#667eea] to-[#764ba2] p-8 max-md:p-4 dark:from-[#1e1b4b] dark:to-[#312e81]">
      <div className="w-full max-w-[450px] rounded-xl bg-(--background-light) p-10 shadow-(--shadow-lg) max-md:p-6">
        {logo && (
          <div className="mb-6 flex justify-center">
            <Logo size="medium" />
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

export function AuthFooter({ children }: { children: ReactNode }) {
  return <p className="mt-6 text-center text-(--text-secondary)">{children}</p>;
}

export function Divider() {
  return (
    <div className="my-6 flex h-px items-center bg-(--border-color) text-center text-[0.875rem] text-(--text-secondary) before:flex-1 before:border-b before:border-(--border-color) before:content-[''] after:flex-1 after:border-b after:border-(--border-color) after:content-['']">
      <span className="px-4 dark:bg-[#1f2937] dark:text-[#9ca3af]">or</span>
    </div>
  );
}

// the green badge + box look came from admin css leaking onto these screens
export function AuthStatus({
  icon,
  title,
  message,
  children,
}: {
  icon: string;
  title: string;
  message: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="py-8 text-center">
      <div className="mb-4 flex size-8 items-center justify-center rounded-full bg-[#065f46] text-[1.2rem] text-white">
        {icon}
      </div>
      <h2 className="mb-4 text-[1.875rem] font-bold text-(--text-primary) max-md:text-[1.35rem]!">
        {title}
      </h2>
      <p className="my-6 flex items-center justify-center gap-3 rounded-lg border border-[#86efac] bg-[#f0fdf4] p-4 text-center text-[1.1rem] leading-[1.6] font-semibold text-[#166534] [&_strong]:text-(--primary-color)">
        {message}
      </p>
      {children}
    </div>
  );
}

export const STATUS_INSTRUCTIONS =
  "mx-auto mb-8 max-w-[500px] text-[1rem] leading-[1.6] text-(--text-secondary)";
