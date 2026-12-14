import { describe, expect, it } from "vitest";

import { sessionsToIcs } from "./calendar";

const session = { id: "s1", title: "Week 1", session_date: "2027-01-05T10:30:00+00:00" };

describe("sessionsToIcs", () => {
  it("writes each session in UTC with the join link", () => {
    const ics = sessionsToIcs(
      [session, { ...session, id: "s2", duration_minutes: 45 }],
      "Hindi",
      "https://meet.example.com/abc",
    );
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics).toContain("DTSTART:20270105T103000Z");
    expect(ics).toContain("SUMMARY:Hindi: Week 1");
    expect(ics).toContain("DURATION:PT45M");
    expect(ics).toContain("URL:https://meet.example.com/abc");
  });

  it("leaves out a link that isn't a web address", () => {
    expect(sessionsToIcs([session], "Hindi", "javascript:alert(1)")).not.toContain("alert");
  });
});
