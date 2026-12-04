import type { ReactNode } from "react";

type Props = {
  title: string;
  updated: string;
  children: ReactNode;
};

export default function LegalPage({ title, updated, children }: Props) {
  return (
    <div className="min-h-screen bg-(--background-light) px-4 py-8">
      <div className="mx-auto max-w-[900px] rounded-lg bg-white p-12 shadow-(--shadow) max-md:px-6 max-md:py-8 dark:bg-card [&_a]:text-(--primary-color) [&_a]:underline [&_a:hover]:text-(--primary-hover) [&_h2]:mt-8 [&_h2]:mb-4 [&_h2]:text-[1.75rem] [&_h2]:text-(--text-primary) max-md:[&_h2]:text-[1.5rem] [&_h3]:mt-6 [&_h3]:mb-3 [&_h3]:text-[1.25rem] [&_h3]:text-(--text-primary) max-md:[&_h3]:text-[1.125rem] [&_li]:mb-2 [&_li]:leading-[1.8] [&_li]:text-(--text-secondary) [&_p]:mb-4 [&_p]:leading-[1.8] [&_p]:text-(--text-secondary) [&_section]:mb-10 [&_ul]:mb-4 [&_ul]:ml-6">
        <h1 className="mb-2 border-b-3 border-(--primary-color) pb-4 text-[2.5rem] text-(--primary-color) max-md:text-[2rem]">
          {title}
        </h1>
        <p className="text-[0.95rem] italic">Last Updated: {updated}</p>
        {children}
      </div>
    </div>
  );
}
