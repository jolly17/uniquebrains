import type { ReactNode } from "react";

type Props = {
  title: string;
  updated: string;
  children: ReactNode;
};

export default function LegalPage({ title, updated, children }: Props) {
  return (
    <div className="max-w-[70ch] [&_a]:text-(--brand-ink) [&_a]:underline [&_h2]:mt-10 [&_h2]:mb-4 [&_h2]:text-[1.75rem] max-md:[&_h2]:text-[1.5rem] [&_h3]:mt-6 [&_h3]:mb-3 [&_h3]:text-[1.25rem] max-md:[&_h3]:text-[1.125rem] [&_li]:mb-2 [&_li]:leading-[1.8] [&_li]:text-(--ink) [&_p]:mb-4 [&_p]:leading-[1.8] [&_p]:text-(--ink) [&_section]:mb-10 [&_ul]:mb-4 [&_ul]:ml-6">
      <h1 className="mb-2 text-[2.5rem] max-md:text-[2rem]">{title}</h1>
      <p className="text-base text-(--muted-ink)">Last Updated: {updated}</p>
      {children}
    </div>
  );
}
