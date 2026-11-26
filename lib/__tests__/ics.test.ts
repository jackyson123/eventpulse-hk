import { describe, expect, it } from "vitest";
import { buildEventIcs, foldLine, icsFileName } from "../ics";
import type { EventItem } from "../types";

function event(overrides: Partial<EventItem> = {}): EventItem {
  return {
    id: "189639",
    titleC: "《樂‧韻》學生演唱會2026",
    titleE: "Student Concert 2026",
    cat1: "inc4",
    cat2: "inc4sc1",
    genre: "music",
    dateTextC: "19/12/2026 (六) 19:30",
    dateTextE: "19/12/2026 (Sat) 19:30",
    occurrences: [
      { date: "2026-12-19", times: ["19:30"] },
      { date: "2026-12-20", times: ["15:00"] },
    ],
    nextDate: "2026-12-19",
    lastDate: "2026-12-20",
    lat: 22.29386,
    lng: 114.17053,
    recurring: false,
    spanStart: "2026-12-19",
    spanEnd: "2026-12-20",
    venueId: "50110014",
    venueNameC: "香港文化中心 (音樂廳)",
    venueNameE: "Hong Kong Cultural Centre (Concert Hall)",
    district: "油尖旺區",
    region: "kln",
    address: "九龍尖沙咀梳士巴利道10號",
    priceC: "$300",
    priceE: "$300",
    isFree: false,
    descC: "一場學生音樂會，\n節目長約兩小時。",
    descE: "A student concert.",
    urlC: "https://example.com/concert",
    urlE: "https://example.com/concert",
    ticketUrlC: "",
    ticketUrlE: "",
    enquiry: "9223 9580",
    email: "",
    saleDate: "",
    ageLimitC: "適合6歲或以上",
    ageLimitE: "Aged 6+",
    presenterC: "新青年協會主辦",
    presenterE: "Presented by New Young Association",
    remarkC: "",
    remarkE: "",
    ...overrides,
  };
}

describe("foldLine", () => {
  it("keeps every line within 75 octets", () => {
    const long = "SUMMARY:" + "香港藝文活動通".repeat(20);
    const folded = foldLine(long);
    for (const line of folded.split("\r\n")) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
    expect(folded.replace(/\r\n /g, "")).toBe(long);
  });

  it("never splits a multi-byte character", () => {
    const folded = foldLine("X" + "節".repeat(40));
    for (const line of folded.split("\r\n")) {
      expect(line).not.toMatch(/\uFFFD/);
    }
  });
});

describe("buildEventIcs", () => {
  const ics = buildEventIcs(event(), { lang: "zh", now: new Date("2026-11-26T06:00:00Z") });
  const unfolded = ics.replace(/\r\n /g, "");

  it("is a well-formed calendar", () => {
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.trimEnd().endsWith("END:VCALENDAR")).toBe(true);
    expect(ics).toContain("VERSION:2.0");
    expect(ics).toContain("TZID:Asia/Hong_Kong");
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
  });

  it("uses Hong Kong wall-clock time for the first date and repeats later dates", () => {
    expect(ics).toContain("DTSTART;TZID=Asia/Hong_Kong:20261219T193000");
    expect(ics).toContain("DTEND;TZID=Asia/Hong_Kong:20261219T213000");
    expect(ics).toContain("RDATE;TZID=Asia/Hong_Kong:20261220T193000");
  });

  it("escapes commas, semicolons and newlines", () => {
    expect(unfolded).toContain("DESCRIPTION:Student Concert 2026\\n\\n一場學生音樂會，\\n節目長約兩小時。");
    expect(unfolded).toContain("LOCATION:香港文化中心 (音樂廳)\\, 九龍尖沙咀梳士巴利道10號");
    expect(ics).not.toContain("SUMMARY:Student Concert 2026");
  });

  it("writes the English title in English mode", () => {
    const en = buildEventIcs(event(), { lang: "en" });
    expect(en).toContain("SUMMARY:Student Concert 2026");
  });

  it("falls back to an all-day event when no time is known", () => {
    const allDay = buildEventIcs(
      event({ occurrences: [{ date: "2026-12-19", times: [] }], nextDate: "2026-12-19" }),
      { lang: "zh" },
    );
    expect(allDay).toContain("DTSTART;VALUE=DATE:20261219");
  });

  it("sanitises the download file name", () => {
    expect(icsFileName(event(), "zh")).toBe("eventpulse-189639-《樂‧韻》學生演唱會2026.ics");
    expect(icsFileName(event({ titleC: 'a/b:c*?"<>|' }), "zh")).toBe("eventpulse-189639-abc.ics");
  });
});
