// the three materials. lip = you can press it, nothing else gets one
//   press: laminated picture card, bottom lip, sinks when pressed or selected
//   sheet: flat panel for content
//   note:  tinted label, no border

export const PRESS =
  "cursor-pointer rounded-[0.875rem] border-[1.5px] border-(--line) bg-(--surface) text-(--ink) no-underline shadow-[0_4px_0_var(--lip)] transition-[translate,box-shadow,border-color] duration-75 hover:border-(--sec) active:translate-y-1 active:shadow-none aria-pressed:translate-y-1 aria-pressed:shadow-none aria-pressed:border-(--sec) aria-pressed:bg-(--sec-tint) aria-[current=page]:translate-y-1 aria-[current=page]:shadow-none aria-[current=page]:border-(--sec) aria-[current=page]:bg-(--sec-tint) data-[state=on]:translate-y-1 data-[state=on]:shadow-none data-[state=on]:border-(--sec) data-[state=on]:bg-(--sec-tint)";

export const SHEET = "rounded-[1.25rem] border-[1.5px] border-(--line) bg-(--surface)";
export const NOTE = "rounded-[0.875rem] bg-(--sec-tint) px-5 py-4 text-(--ink)";

// for shadcn <Button className={...}>, picked by variant
const BTN = "h-auto rounded-[0.875rem] px-5 py-2.5 text-base font-bold transition-[translate,box-shadow] duration-75 active:translate-y-1 active:shadow-none disabled:active:translate-y-0";
export const BTN_LIP = {
  default: `${BTN} shadow-[0_4px_0_var(--brand-lip)]`,
  outline: `${BTN} border-[1.5px] border-(--line) bg-(--surface) shadow-[0_4px_0_var(--lip)] hover:bg-(--surface-2)`,
  destructive: `${BTN} shadow-[0_4px_0_var(--danger-lip)]`,
  sm: "px-3 py-1.5 text-sm",
  lg: "px-7 py-3.5 text-lg",
};

// ToggleGroupItem / chips
export const CHIP = `h-auto ${PRESS} px-4 py-2 font-bold`;

// form bits
export const FIELD =
  "w-full rounded-[0.875rem] border-[1.5px] border-(--line) bg-(--surface) px-4 py-3 text-base text-(--ink) focus:border-(--brand) focus:outline-none";
export const FORM_GROUP = "flex flex-col gap-2";
export const FORM_LABEL = "font-bold text-(--ink)";
export const FORM_HINT = "text-[0.9375rem] text-(--muted-ink)";

// old names, still imported in a few places until the sweep finishes
export const CARD = PRESS;
export const BTN_PRIMARY = `inline-flex items-center justify-center gap-2 bg-(--brand) text-(--on-brand) ${BTN_LIP.default}`;
export const BTN_SECONDARY = `inline-flex items-center justify-center gap-2 text-(--ink) ${BTN_LIP.outline}`;
export const BTN_DANGER = `inline-flex items-center justify-center gap-2 bg-(--danger) text-white ${BTN_LIP.destructive}`;
export const BTN_SUBMIT = BTN_PRIMARY;
export const BTN_CANCEL = BTN_SECONDARY;
export const BTN_SM = "!px-3 !py-1.5 !text-sm";
export const BTN_PRIMARY_OFF = "";
export const SECTION_NOTE = NOTE;
export const INFO_BANNER = `${NOTE} mb-4 flex items-start gap-3 [&_p]:m-0`;
export const CHECK_LABEL = `${PRESS} mb-2 flex items-center gap-3 p-3 font-bold`;
export const CHECK_TEXT = "font-bold text-(--ink)";
export const CHAR_COUNT = "absolute top-0 right-0 text-sm text-(--muted-ink)";
export const LOADING = "p-12 text-center text-lg text-(--muted-ink)";
export const LOADING_GRID = "grid gap-6 p-12 text-center";
export const ERROR_BOX =
  "fixed right-6 bottom-6 z-[1000] flex max-w-[400px] items-center gap-3 rounded-[0.875rem] bg-(--color-danger-light) px-5 py-4 font-bold text-(--ink)";
export const ADMIN_SPINNER =
  "size-10 animate-spin rounded-full border-4 border-(--line) border-t-(--brand)";
