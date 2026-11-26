import { describe, expect, it } from "vitest";
import {
  addDays,
  extractTimes,
  formatDate,
  parseLcsdDates,
  todayInHK,
  weekdayOf,
  weekendWindow,
} from "../dates";

describe("todayInHK", () => {
  it("returns the Hong Kong calendar date, not UTC", () => {
    // 2026-11-26 23:30 UTC is already 2026-11-27 07:30 in Hong Kong.
    expect(todayInHK(new Date("2026-11-26T23:30:00Z"))).toBe("2026-11-27");
    expect(todayInHK(new Date("2026-11-26T05:00:00Z"))).toBe("2026-11-26");
  });
});

describe("calendar helpers", () => {
  it("adds days across month and year boundaries", () => {
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("knows weekdays", () => {
    expect(weekdayOf("2026-11-26")).toBe(4); // Thursday
    expect(weekdayOf("2026-11-27")).toBe(5); // Friday
    expect(weekdayOf("2026-11-29")).toBe(0); // Sunday
  });
});

describe("weekendWindow", () => {
  it("points at the coming Friday–Sunday midweek", () => {
    expect(weekendWindow("2026-11-26")).toMatchObject({
      friday: "2026-11-27",
      saturday: "2026-11-28",
      sunday: "2026-11-29",
      start: "2026-11-27",
      end: "2026-11-29",
    });
  });

  it("keeps the current weekend on Friday, Saturday and Sunday", () => {
    expect(weekendWindow("2026-11-27").start).toBe("2026-11-27");
    expect(weekendWindow("2026-11-28").start).toBe("2026-11-27");
    expect(weekendWindow("2026-11-29").start).toBe("2026-11-27");
    expect(weekendWindow("2026-11-29").end).toBe("2026-11-29");
  });
});

describe("extractTimes", () => {
  it("normalises 12-hour and Chinese times", () => {
    expect(extractTimes("19/12/2026 (六) 19:30")).toEqual(["19:30"]);
    expect(extractTimes("12/12/2026 (六) 15:00, 19:30")).toEqual(["15:00", "19:30"]);
    expect(extractTimes("5/12/2026 (星期六) 7:30pm-9:30pm")).toEqual(["19:30", "21:30"]);
    expect(extractTimes("下午3:00")).toEqual(["15:00"]);
    expect(extractTimes("上午11:00")).toEqual(["11:00"]);
  });

  it("ignores durations and other numbers", () => {
    expect(extractTimes("每場演出長約1小時")).toEqual([]);
  });
});

describe("parseLcsdDates", () => {
  it("parses a single dated performance", () => {
    const parsed = parseLcsdDates("19/12/2026 (六) 19:30");
    expect(parsed.occurrences).toEqual([{ date: "2026-12-19", times: ["19:30"] }]);
    expect(parsed.spanStart).toBe("2026-12-19");
    expect(parsed.spanEnd).toBe("2026-12-19");
  });

  it("parses multi-line runs with several times per day", () => {
    const parsed = parseLcsdDates(
      "11/12/2026 (五) 19:30\n12/12/2026 (六) 15:00, 19:30\n13/12/2026 (日) 11:00, 15:00",
    );
    expect(parsed.occurrences.map((o) => o.date)).toEqual(["2026-12-11", "2026-12-12", "2026-12-13"]);
    expect(parsed.occurrences[1].times).toEqual(["15:00", "19:30"]);
    expect(parsed.spanEnd).toBe("2026-12-13");
  });

  it("expands day ranges inside one month", () => {
    const parsed = parseLcsdDates("18-20/12/2026 (五至日) 20:00");
    expect(parsed.occurrences.map((o) => o.date)).toEqual(["2026-12-18", "2026-12-19", "2026-12-20"]);
  });

  it("expands full date ranges and keeps a span", () => {
    const parsed = parseLcsdDates("1/12/2026-15/12/2026 10:00");
    expect(parsed.occurrences).toHaveLength(15);
    expect(parsed.spanStart).toBe("2026-12-01");
    expect(parsed.spanEnd).toBe("2026-12-15");
  });

  it("parses Chinese-format dates", () => {
    const parsed = parseLcsdDates("2026年12月5日至12月20日 (逢星期六) 14:00-16:00");
    expect(parsed.occurrences.length).toBeGreaterThanOrEqual(2);
    expect(parsed.spanStart).toBe("2026-12-05");
    expect(parsed.spanEnd).toBe("2026-12-20");
    expect(parsed.recurring).toBe(true);
  });

  it("turns whole-month runs into weekly dates inside the span", () => {
    const parsed = parseLcsdDates("6/2026-12/2026 (逢星期二) 10:00-12:00");
    expect(parsed.spanStart).toBe("2026-06-01");
    expect(parsed.spanEnd).toBe("2026-12-31");
    expect(parsed.occurrences.length).toBeGreaterThan(10);
    expect(parsed.occurrences.every((o) => weekdayOf(o.date) === 2)).toBe(true);
    expect(parsed.occurrences[0].times).toEqual(["10:00", "12:00"]);
  });

  it("returns nothing for prose-only schedules", () => {
    expect(parseLcsdDates("詳情請參閱網頁").occurrences).toEqual([]);
  });
});

describe("formatDate", () => {
  it("formats bilingual dates", () => {
    expect(formatDate("2026-12-11", "zh")).toBe("12月11日（五）");
    expect(formatDate("2026-12-11", "zh", "long")).toBe("2026年12月11日（星期五）");
    expect(formatDate("2026-12-11", "en")).toBe("11 Dec (Fri)");
    expect(formatDate("2026-12-11", "en", "long")).toBe("11 Dec 2026 (Fri)");
  });
});
