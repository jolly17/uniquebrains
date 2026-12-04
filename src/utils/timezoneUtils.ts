const pad = (n: number | string) => String(n).padStart(2, "0");

// "2:30 PM" or "14:30" -> { hours: 14, minutes: 30 }
export function convertTo24HourParts(time12h?: string | null) {
  const [time, modifier] = (time12h ?? "").split(" ");
  if (!time) return { hours: 0, minutes: 0 };
  const [h, m] = time.split(":");
  let hours = parseInt(h, 10);
  if (modifier) {
    if (h === "12") hours = 0;
    if (modifier.toUpperCase() === "PM") hours += 12;
  }
  return { hours, minutes: parseInt(m, 10) };
}

// "2:30 PM" -> "14:30:00"
export function convertTo24HourFormat(time12h?: string | null) {
  if (!time12h?.split(" ")[0]) return null;
  const { hours, minutes } = convertTo24HourParts(time12h);
  return `${pad(hours)}:${pad(minutes)}:00`;
}

// "14:30" -> "2:30 PM"
export function convertTo12HourFormat(time24h?: string | null) {
  if (!time24h) return "";
  const [hours, minutes] = time24h.split(":").map(Number);
  return `${hours % 12 || 12}:${pad(minutes)} ${hours >= 12 ? "PM" : "AM"}`;
}

// "HH:MM" in the instructor's timezone -> "HH:MM" in the browser's, using today for DST
export function convertToLocalTime(time: string, instructorTimezone?: string | null) {
  if (!time || !instructorTimezone) return time;
  try {
    const [hours, minutes] = time.split(":").map(Number);
    const today = new Date();
    const asUtc = new Date(
      `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}T${pad(hours)}:${pad(minutes)}:00Z`,
    );
    const [instrHours, instrMinutes] = asUtc
      .toLocaleString("en-US", {
        timeZone: instructorTimezone,
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
      })
      .split(":")
      .map(Number);
    const offset = hours * 60 + minutes - (instrHours * 60 + instrMinutes);
    const local = new Date(asUtc.getTime() + offset * 60_000);
    return `${pad(local.getHours())}:${pad(local.getMinutes())}`;
  } catch (error) {
    console.error("Error converting time from", instructorTimezone, ":", error);
    return time;
  }
}

// "14:30" -> "2:30 PM EST"
export function formatTimeWithTimezone(time: string, timezone?: string | null) {
  if (!time) return "";
  try {
    const [hours, minutes] = time.split(":").map(Number);
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    return date.toLocaleString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZoneName: "short",
      ...(timezone ? { timeZone: timezone } : {}),
    });
  } catch (error) {
    console.error("Error formatting time:", error);
    return time;
  }
}

export const getUserTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
export const isSameTimezone = (tz1?: string | null, tz2?: string | null) => tz1 === tz2;
