const DAY_MS = 24 * 60 * 60 * 1000;

// a picked day means the end of that day, local time
export const endOfDay = (day: string) => new Date(`${day}T23:59:59.999`).toISOString();

export const today = () => new Date().toLocaleDateString("en-CA");

export function formatDate(iso: string, withTime = false) {
  const date = new Date(iso);
  return date.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: date.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
    ...(withTime && { hour: "numeric", minute: "2-digit" }),
  });
}

export function dueState(due: string | null) {
  if (!due) return null;
  const left = new Date(due).getTime() - Date.now();
  if (left < 0) return "overdue";
  return left <= 2 * DAY_MS ? "soon" : null;
}
