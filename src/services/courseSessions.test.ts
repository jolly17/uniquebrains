import { createScheduledSessions } from "@/services/sessionService";
import { createCourse } from "@/services/courseService";

const inserted = vi.hoisted(() => [] as { session_date: string }[][]);

vi.mock("@/lib/supabase", () => ({
  supabase: {
    from: (table: string) => ({
      insert: (rows: { session_date: string }[]) => {
        if (table === "sessions") inserted.push(rows);
        return {
          select: () =>
            Object.assign(Promise.resolve({ data: rows, error: null }), {
              single: async () => ({ data: { id: "c1" }, error: null }),
            }),
        };
      },
    }),
  },
}));
vi.mock("@/services/shared", async (original) => ({
  ...(await original<typeof import("@/services/shared")>()),
  requireOwnCourse: vi.fn(),
}));

const before = process.env.TZ;
beforeAll(() => {
  process.env.TZ = "America/Los_Angeles";
});
afterAll(() => {
  process.env.TZ = before;
});
beforeEach(() => {
  inserted.length = 0;
});

const dates = () => inserted[0].map((s) => s.session_date);

it("lays out biweekly sessions in the course timezone up to the end date", async () => {
  await createCourse(
    {
      title: "t",
      description: "d",
      category: "c",
      courseType: "group",
      timezone: "Asia/Kolkata",
      sessionTime: "10:00",
      sessionDuration: "60",
      startDate: "2026-03-02",
      endDate: "2026-03-30",
      hasEndDate: true,
      selectedDays: ["Monday"],
      frequency: "biweekly",
    },
    { id: "u1" },
  );
  // the browser's clocks change on 8 March, that must not skip a week
  expect(dates()).toEqual([
    "2026-03-02T04:30:00.000Z",
    "2026-03-16T04:30:00.000Z",
    "2026-03-30T04:30:00.000Z",
  ]);
});

it("seeds sessions on the picked dates", async () => {
  await createScheduledSessions(
    "c1",
    {
      start_date: "2026-01-05",
      end_date: "2026-01-12",
      has_end_date: true,
      selected_days: ["Monday"],
      session_time: "10:00:00",
      timezone: "Europe/London",
    },
    "u1",
  );
  expect(dates()).toEqual(["2026-01-05T10:00:00.000Z", "2026-01-12T10:00:00.000Z"]);
});
