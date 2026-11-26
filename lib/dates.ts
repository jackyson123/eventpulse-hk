import type { Lang, Occurrence } from "./types";

export const HKT = "Asia/Hong_Kong";
const WEEKDAY_ZH = ["日", "一", "二", "三", "四", "五", "六"];
const WEEKDAY_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_EN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Hong Kong calendar date (YYYY-MM-DD) for a given instant. */
export function todayInHK(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: HKT,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return parts;
}

/** Hong Kong wall-clock time, e.g. "2026-11-26 13:50 HKT". */
export function hkStamp(now: Date = new Date()): string {
  const date = todayInHK(now);
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: HKT,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
  return `${date} ${time} HKT`;
}

export function hkTime(iso: string, now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: HKT,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now instanceof Date && iso ? new Date() : new Date());
}

function utcDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

function isoOf(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(
    date.getUTCDate(),
  ).padStart(2, "0")}`;
}

export function addDays(iso: string, days: number): string {
  const d = utcDate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return isoOf(d);
}

export function diffDays(from: string, to: string): number {
  return Math.round((utcDate(to).getTime() - utcDate(from).getTime()) / 86400000);
}

/** 0 = Sunday … 6 = Saturday */
export function weekdayOf(iso: string): number {
  return utcDate(iso).getUTCDay();
}

export function isValidISODate(iso: string | null | undefined): iso is string {
  return !!iso && /^\d{4}-\d{2}-\d{2}$/.test(iso);
}

export function nextDays(from: string, count: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < count; i++) out.push(addDays(from, i));
  return out;
}

/** The Friday–Sunday window that contains `today` (or the next one when today is Mon–Thu). */
export function weekendWindow(today: string): { friday: string; saturday: string; sunday: string; start: string; end: string } {
  const wd = weekdayOf(today);
  let friday: string;
  if (wd === 5) friday = today;
  else if (wd === 6) friday = addDays(today, -1);
  else if (wd === 0) friday = addDays(today, -2);
  else friday = addDays(today, 5 - wd);
  const saturday = addDays(friday, 1);
  const sunday = addDays(friday, 2);
  return { friday, saturday, sunday, start: friday, end: sunday };
}

export function formatDate(iso: string, lang: Lang, style: "short" | "long" = "short"): string {
  if (!isValidISODate(iso)) return "";
  const [y, m, d] = iso.split("-").map(Number);
  const wd = weekdayOf(iso);
  if (lang === "zh") {
    if (style === "long") return `${y}年${m}月${d}日（星期${WEEKDAY_ZH[wd]}）`;
    return `${m}月${d}日（${WEEKDAY_ZH[wd]}）`;
  }
  if (style === "long") return `${d} ${MONTH_EN[m - 1]} ${y} (${WEEKDAY_EN[wd]})`;
  return `${d} ${MONTH_EN[m - 1]} (${WEEKDAY_EN[wd]})`;
}

export function formatDayNumber(iso: string): { day: string; month: string; weekday: string; monthEn: string } {
  const [, m, d] = iso.split("-").map(Number);
  const wd = weekdayOf(iso);
  return {
    day: String(d).padStart(2, "0"),
    month: `${m}月`,
    weekday: `星期${WEEKDAY_ZH[wd]}`,
    monthEn: MONTH_EN[m - 1],
  };
}

export function weekdayName(iso: string, lang: Lang): string {
  const wd = weekdayOf(iso);
  return lang === "zh" ? `星期${WEEKDAY_ZH[wd]}` : WEEKDAY_EN[wd];
}

export interface ParsedDates {
  occurrences: Occurrence[];
  recurring: boolean;
  spanStart: string | null;
  spanEnd: string | null;
}

const RANGE_SEP = "\\s*(?:-|–|—|~|至|到)\\s*";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function mkDate(y: number, m: number, d: number): string | null {
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return null;
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const iso = `${y}-${pad(m)}-${pad(d)}`;
  const back = utcDate(iso);
  if (back.getUTCMonth() + 1 !== m || back.getUTCDate() !== d) return null;
  return iso;
}

function expandRange(start: string, end: string, cap = 60): string[] {
  const out: string[] = [];
  let cur = start;
  while (out.length < cap && cur <= end) {
    out.push(cur);
    cur = addDays(cur, 1);
  }
  return out;
}

/** Extracts 24h times from one schedule line. */
export function extractTimes(line: string): string[] {
  const times: string[] = [];
  const re = /(上午|下午|晚上|am|pm)?\s*(\d{1,2})\s*[:：]\s*(\d{2})\s*(am|pm)?/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) {
    let h = Number(m[2]);
    const min = Number(m[3]);
    const ap = (m[4] || "").toLowerCase();
    const cn = m[1] || "";
    if (cn === "下午" || cn === "晚上") {
      if (h < 12) h += 12;
    } else if (ap === "pm" && h < 12) {
      h += 12;
    } else if (ap === "am" && h === 12) {
      h = 0;
    }
    if (h < 0 || h > 23 || min > 59) continue;
    times.push(`${pad(h)}:${pad(min)}`);
  }
  // "8pm" / "7.30pm" style without a colon
  const re2 = /(?<![\d:：])(\d{1,2})\s*(am|pm)\b/gi;
  while ((m = re2.exec(line))) {
    let h = Number(m[1]);
    const ap = m[2].toLowerCase();
    if (ap === "pm" && h < 12) h += 12;
    if (ap === "am" && h === 12) h = 0;
    if (h > 23) continue;
    const t = `${pad(h)}:00`;
    if (!times.includes(t)) times.push(t);
  }  // "1930-2130" style runs without a colon
  const re3 = /(?<!\d)([01]?\d|2[0-3])([0-5]\d)\s*[-–]\s*([01]?\d|2[0-3])([0-5]\d)(?!\d)/g;
  while ((m = re3.exec(line))) {
    for (const t of [`${m[1]}:${m[2]}`, `${m[3]}:${m[4]}`]) {
      const [h, mi] = t.split(":");
      if (!times.includes(`${pad(Number(h))}:${mi}`)) times.push(`${pad(Number(h))}:${mi}`);
    }
  }

  return Array.from(new Set(times)).sort();
}

/** Parses an LCSD `predateC` block into concrete occurrences plus its overall run. */
export function parseLcsdDates(text: string): ParsedDates {
  const occurrences = new Map<string, string[]>();
  let spanStart: string | null = null;
  let spanEnd: string | null = null;
  let recurring = false;
  let firstTimes: string[] = [];

  const push = (iso: string, times: string[]) => {
    if (!isValidISODate(iso)) return;
    const prev = occurrences.get(iso) ?? [];
    const merged = Array.from(new Set([...prev, ...times])).sort();
    occurrences.set(iso, merged);
    if (!spanStart || iso < spanStart) spanStart = iso;
    if (!spanEnd || iso > spanEnd) spanEnd = iso;
  };

  const lines = (text || "").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.replace(/　/g, " ").trim();
    if (!line) continue;
    const times = extractTimes(line);
    if (times.length && !firstTimes.length) firstTimes = times;
    let work = line;
    const blank = (s: string) => " ".repeat(s.length);
    const lineYear = Number(/(\d{4})\s*年/.exec(line)?.[1]);

    // dd/mm/yyyy - dd/mm/yyyy
    const fullRange = new RegExp(
      `(\\d{1,2})/(\\d{1,2})/(\\d{4})${RANGE_SEP}(\\d{1,2})/(\\d{1,2})/(\\d{4})`,
      "g",
    );
    work = work.replace(fullRange, (m0, d1, m1, y1, d2, m2, y2) => {
      const s = mkDate(Number(y1), Number(m1), Number(d1));
      const e = mkDate(Number(y2), Number(m2), Number(d2));
      if (s && e && s <= e) for (const d of expandRange(s, e)) push(d, times);
      return blank(m0);
    });

    // dd-dd/mm/yyyy
    const dayRange = new RegExp(`(\\d{1,2})${RANGE_SEP}(\\d{1,2})/(\\d{1,2})/(\\d{4})`, "g");
    work = work.replace(dayRange, (m0, d1, d2, mo, y) => {
      const s = mkDate(Number(y), Number(mo), Math.min(Number(d1), Number(d2)));
      const e = mkDate(Number(y), Number(mo), Math.max(Number(d1), Number(d2)));
      if (s && e) for (const d of expandRange(s, e, 31)) push(d, times);
      return blank(m0);
    });

    // yyyy年mm月dd日 至 mm月dd日 (recurring runs, year inherited)
    const cnRange = new RegExp(
      `(?:(\\d{4})\\s*年\\s*)?(\\d{1,2})\\s*月\\s*(\\d{1,2})\\s*日\\s*(?:-|–|—|至|到)\\s*(?:(\\d{4})\\s*年\\s*)?(\\d{1,2})\\s*月\\s*(\\d{1,2})\\s*日`,
      "g",
    );
    work = work.replace(cnRange, (m0, y1, mo1, d1, y2, mo2, d2) => {
      const year = Number(y1) || lineYear;
      if (!year) return m0;
      const endYear = Number(y2) || (Number(mo2) < Number(mo1) ? year + 1 : year);
      const s = mkDate(year, Number(mo1), Number(d1));
      const e = mkDate(endYear, Number(mo2), Number(d2));
      if (s && e && s <= e) for (const d of expandRange(s, e, 62)) push(d, times);
      return blank(m0);
    });

    // yyyy年mm月dd日
    work = work.replace(/(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/g, (m0, y, mo, d) => {
      const iso = mkDate(Number(y), Number(mo), Number(d));
      if (iso) push(iso, times);
      return blank(m0);
    });

    // dd.mm.yyyy - dd.mm.yyyy
    work = work.replace(/(\d{1,2})\.(\d{1,2})\.(\d{4})\s*(?:-|–|—|至)\s*(\d{1,2})\.(\d{1,2})\.(\d{4})/g, (m0, d1, m1, y1, d2, m2, y2) => {
      const s = mkDate(Number(y1), Number(m1), Number(d1));
      const e = mkDate(Number(y2), Number(m2), Number(d2));
      if (s && e && s <= e) for (const d of expandRange(s, e, 62)) push(d, times);
      return blank(m0);
    });

    // dd.mm.yyyy
    work = work.replace(/(\d{1,2})\.(\d{1,2})\.(\d{4})/g, (m0, d, mo, y) => {
      const iso = mkDate(Number(y), Number(mo), Number(d));
      if (iso) push(iso, times);
      return blank(m0);
    });

    // mm月dd日 - mm月dd日 (year inherited from the line)
    const cnMonthDay = new RegExp(`(\\d{1,2})\\s*月\\s*(\\d{1,2})\\s*日${RANGE_SEP}(\\d{1,2})\\s*月\\s*(\\d{1,2})\\s*日`, "g");
    work = work.replace(cnMonthDay, (m0, mo1, d1, mo2, d2) => {
      const y = lineYear;
      const s = mkDate(y, Number(mo1), Number(d1));
      const e = mkDate(y, Number(mo2), Number(d2));
      if (s && e && s <= e) for (const d of expandRange(s, e, 62)) push(d, times);
      return blank(m0);
    });

    // mm月dd日 (year inherited from the line)
    work = work.replace(/(\d{1,2})\s*月\s*(\d{1,2})\s*日/g, (m0, mo, d) => {
      if (!lineYear) return m0;
      const iso = mkDate(lineYear, Number(mo), Number(d));
      if (iso) push(iso, times);
      return blank(m0);
    });

    // mm/yyyy - mm/yyyy  (whole-month runs)
    const monthRun = new RegExp(`(\\d{1,2})/(\\d{4})${RANGE_SEP}(\\d{1,2})/(\\d{4})`, "g");
    work = work.replace(monthRun, (m0, mo1, y1, mo2, y2) => {
      const s = mkDate(Number(y1), Number(mo1), 1);
      const end = new Date(Date.UTC(Number(y2), Number(mo2), 0));
      const e = mkDate(end.getUTCFullYear(), end.getUTCMonth() + 1, end.getUTCDate());
      if (s && e && s <= e) {
        if (!spanStart || s < spanStart) spanStart = s;
        if (!spanEnd || e > spanEnd) spanEnd = e;
      }
      return blank(m0);
    });

    // mm月-mm月 yyyy
    const cnMonthRun = new RegExp(`(\\d{1,2})\\s*月${RANGE_SEP}(\\d{1,2})\\s*月\\s*(\\d{4})`, "g");
    work = work.replace(cnMonthRun, (m0, mo1, mo2, y) => {
      const s = mkDate(Number(y), Number(mo1), 1);
      const end = new Date(Date.UTC(Number(y), Number(mo2), 0));
      const e = mkDate(Number(y), Number(mo2), end.getUTCDate());
      if (s && e && s <= e) {
        if (!spanStart || s < spanStart) spanStart = s;
        if (!spanEnd || e > spanEnd) spanEnd = e;
      }
      return blank(m0);
    });

    // dd/mm/yyyy
    work.replace(/(\d{1,2})\/(\d{1,2})\/(\d{4})/g, (m0, d, mo, y) => {
      const iso = mkDate(Number(y), Number(mo), Number(d));
      if (iso) push(iso, times);
      return m0;
    });

    if (/(?:逢|逄)星期|every\s+(Mon|Tue|Wed|Thu|Fri|Sat|Sun)/i.test(line)) recurring = true;
  }

  const list: Occurrence[] = Array.from(occurrences.entries())
    .map(([date, times]) => ({ date, times }))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  // Weekly programmes ("逢星期五") inside a dated run: expand the weekday into real dates.
  const runStart: string = spanStart ?? "";
  const runEnd: string = spanEnd ?? "";
  if (recurring && runStart && runEnd) {
    const weekdays = new Set<number>();
    const map: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 0, 天: 0 };
    for (const m of (text || "").matchAll(/星期([一二三四五六日天])/g)) weekdays.add(map[m[1]]);
    const enDays: Record<string, number> = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
    for (const m of (text || "").matchAll(/\b(?:every|each)\s+(sun|mon|tue|wed|thu|fri|sat)[a-z]*/gi)) {
      weekdays.add(enDays[m[1].toLowerCase()]);
    }
    if (weekdays.size) {
      const fallbackTimes = list.find((o) => o.times.length)?.times ?? firstTimes;
      let cur = runStart;
      let guard = 0;
      const hardStop = addDays(runStart, 140);
      const limit = hardStop < runEnd ? hardStop : runEnd;
      while (cur <= limit && guard < 140) {
        if (weekdays.has(weekdayOf(cur)) && !occurrences.has(cur)) {
          occurrences.set(cur, fallbackTimes);
        }
        cur = addDays(cur, 1);
        guard++;
      }
    }
  }

  const finalList: Occurrence[] = Array.from(occurrences.entries())
    .map(([date, times]) => ({ date, times }))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  return { occurrences: finalList.length ? finalList : list, recurring, spanStart, spanEnd };
}

/** First listed date on or after `today`. */
export function firstUpcoming(occurrences: Occurrence[], today: string): string | null {
  for (const o of occurrences) if (o.date >= today) return o.date;
  return null;
}

/** True when the programme is happening on any day inside [start, end]. */
export function occursWithin(
  occurrences: Occurrence[],
  spanStart: string | null,
  spanEnd: string | null,
  recurring: boolean,
  start: string,
  end: string,
): boolean {
  if (occurrences.some((o) => o.date >= start && o.date <= end)) return true;
  if (recurring && spanStart && spanEnd) return spanStart <= end && spanEnd >= start;
  return false;
}

export function timesLabel(times: string[], lang: Lang): string {
  if (!times.length) return lang === "zh" ? "時間待定" : "Time TBC";
  if (times.length === 1) return times[0];
  return `${times[0]}–${times[times.length - 1]}`;
}

/** ICS local date-time in Asia/Hong_Kong, e.g. 20261211T193000 */
export function icsLocalDateTime(iso: string, time: string): string {
  return `${iso.replace(/-/g, "")}T${time.replace(":", "")}00`;
}
