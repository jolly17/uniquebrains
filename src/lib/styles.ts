// class strings for looks that repeat across pages, ported from the legacy css

// the old .btn-primary as it actually rendered once every stylesheet had its say
export const BTN_PRIMARY =
  "inline-block cursor-pointer rounded-lg bg-[#667eea] px-6 py-3 text-center text-[1rem] font-semibold text-white shadow-[0_4px_12px_rgba(102,126,234,0.3)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338ca] hover:shadow-[0_6px_20px_rgba(102,126,234,0.4)] max-md:min-h-11 max-md:w-full max-md:px-4 max-md:text-[0.875rem]";

// the grey .btn-secondary most pages ended up with (hover text really did go white)
export const BTN_SECONDARY =
  "inline-block cursor-pointer rounded-lg bg-[#e0e0e0] px-6 py-3 text-center text-[1rem] font-semibold text-[#333] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#f3f4f6] hover:text-white dark:bg-[#374151] dark:text-[#e5e7eb] dark:hover:bg-[#4b5563] max-md:min-h-11 max-md:w-full max-md:px-4 max-md:text-[0.875rem]";

// page-level loading line and the fixed red error box the legacy .loading/.error-message rendered as
export const LOADING = "p-12 text-center text-[18px] leading-[1.6] text-(--text-secondary)";
export const ERROR_BOX =
  "fixed right-8 bottom-8 z-[1000] mt-1.5 mb-8 flex max-w-[400px] items-center justify-between gap-3 rounded-lg border-2 border-[#ef4444] bg-[#fee2e2] p-12 text-center text-[1.1rem] leading-[1.5] text-[#666] shadow-[0_4px_12px_rgba(0,0,0,0.15)] max-md:right-4 max-md:bottom-4 max-md:left-4 max-md:max-w-none";

// form bits shared by the community forms
export const FIELD =
  "w-full rounded-lg border-2 border-[#e0e0e0] font-[inherit] transition-[border-color] duration-200 focus:border-[#667eea] focus:outline-none dark:border-[#374151] dark:bg-[#1f2937] dark:text-[#f9fafb] dark:focus:border-[#6366f1]";
export const CHECK_LABEL =
  "mb-2 block cursor-pointer rounded-lg border border-[#e5e7eb] bg-white p-3 text-[15.2px] leading-[1.6] font-medium text-[#374151] transition-all duration-200 hover:bg-[#f9fafb] dark:border-[#374151] dark:bg-[#1f2937] dark:text-[#e5e7eb] dark:hover:bg-[#374151]";
export const CHECK_TEXT = "text-[15px] font-medium text-(--text-primary)";
export const BTN_CANCEL =
  "rounded-md border border-[#d1d5db] bg-white px-6 py-3 text-[16px] font-medium text-[#374151] transition-all duration-200 hover:bg-[#f9fafb] dark:border-[#4b5563] dark:bg-[#374151] dark:text-[#e5e7eb] dark:hover:bg-[#4b5563]";
export const BTN_SUBMIT =
  "inline-block cursor-pointer rounded-lg bg-linear-135 from-[#667eea] to-[#764ba2] px-7 py-3 text-[15px] font-semibold text-white shadow-[0_4px_12px_rgba(102,126,234,0.3)] transition-all duration-200 hover:enabled:-translate-y-0.5 hover:enabled:shadow-[0_6px_20px_rgba(102,126,234,0.4)] disabled:cursor-not-allowed disabled:opacity-60 max-md:w-full";
export const FORM_GROUP = "relative mb-4 flex flex-col gap-3";
export const FORM_LABEL =
  "mb-2 block text-[15.2px] leading-[1.6] font-medium text-[#374151] dark:text-[#e5e7eb]";
export const FORM_HINT = "mt-2 block text-[14px] text-[#6b7280]";
export const CHAR_COUNT = "absolute top-0 right-0 text-[12px] leading-[1.6] text-[#999]";

// blue left-bordered note under section titles on onboarding and the profile page
export const SECTION_NOTE =
  "m-0 rounded-lg border-l-4 border-(--primary-color) bg-[#eff6ff] p-4 text-[0.9375rem] leading-[1.6] text-(--text-secondary) dark:bg-[rgba(99,102,241,0.12)]";

// pages whose .loading-state picked up the care page's skeleton grid, so the text sits in the left column
export const LOADING_GRID =
  "grid grid-cols-2 gap-6 p-12 text-center max-desk:grid-cols-1 max-lg:grid-cols-2 max-md:grid-cols-1 max-md:gap-4";

// .btn-danger as it rendered: red text on red until hover, another page's css won
export const BTN_DANGER =
  "inline-block cursor-pointer rounded-md bg-[#ef4444] px-4 py-2 text-center text-[14px] font-medium text-[#ef4444] shadow-[0_4px_12px_rgba(239,68,68,0.3)] transition-all duration-200 hover:-translate-y-0.5 hover:text-white hover:shadow-[0_6px_20px_rgba(239,68,68,0.4)] max-md:min-h-11 max-md:w-full max-md:py-3";

// .btn-sm on top of a btn, nowrap leaked in from the course students css
export const BTN_SM = "rounded-sm px-3 py-1 text-[0.875rem] whitespace-nowrap max-md:py-3";

// light blue note box under the course tab headings
export const INFO_BANNER =
  "mb-4 flex items-start gap-3 rounded-md border-l-4 border-[#3b82f6] bg-[#eff6ff] p-4 dark:bg-[rgba(59,130,246,0.12)] [&_p]:m-0 [&_p]:text-[0.95rem] [&_p]:leading-[1.6] [&_p]:text-(--text-primary)";

// admin pages: the dashboard's spinner won over every other admin stylesheet's
export const ADMIN_SPINNER =
  "size-10 animate-[spin_0.8s_linear_infinite] rounded-full border-3 border-[#e5e7eb] border-t-[#4f46e5]";

// a stray .btn-primary:disabled turned busy primary buttons grey
export const BTN_PRIMARY_OFF =
  "disabled:cursor-not-allowed disabled:bg-[#9ca3af] disabled:opacity-60";
