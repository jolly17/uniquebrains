import { isoDay } from "@/pages/manage-sessions/utils";
import { inZone, parseDay, zonedTime } from "@/utils/timezoneUtils";

// west of UTC is where date-only strings used to slip a day
const before = process.env.TZ;
beforeAll(() => {
  process.env.TZ = "America/Los_Angeles";
});
afterAll(() => {
  process.env.TZ = before;
});

it("keeps calendar dates", () => {
  expect(parseDay("2026-03-02").getDate()).toBe(2);
  // evening here is already tomorrow in UTC
  expect(isoDay(new Date(2026, 2, 2, 20, 0))).toBe("2026-03-02");
});

it("reads a wall clock time in the given timezone", () => {
  const at = (day: string, tz: string) => zonedTime(parseDay(day), 10, 0, tz).toISOString();
  expect(at("2026-01-05", "Asia/Kolkata")).toBe("2026-01-05T04:30:00.000Z");
  // either side of the US clock change
  expect(at("2026-03-07", "America/New_York")).toBe("2026-03-07T15:00:00.000Z");
  expect(at("2026-03-08", "America/New_York")).toBe("2026-03-08T14:00:00.000Z");
  expect(inZone(new Date("2026-01-04T20:00:00Z"), "Asia/Kolkata").getDate()).toBe(5);
});
