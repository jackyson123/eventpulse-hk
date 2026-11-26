import { icsLocalDateTime } from "./dates";
import type { EventItem, Lang } from "./types";

function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/** RFC 5545 line folding at 75 octets (UTF-8), never splitting a character. */
export function foldLine(line: string): string {
  const encoder = new TextEncoder();
  const out: string[] = [];
  let current = "";
  let bytes = 0;
  let limit = 75;
  for (const ch of line) {
    const size = encoder.encode(ch).length;
    if (bytes + size > limit) {
      out.push(current);
      current = ch;
      bytes = size;
      limit = 74; // continuation lines start with a space
    } else {
      current += ch;
      bytes += size;
    }
  }
  out.push(current);
  return out.join("\r\n ");
}

function dtStamp(now: Date): string {
  return `${now.toISOString().replace(/[-:]/g, "").split(".")[0]}Z`;
}

export interface IcsOptions {
  lang: Lang;
  now?: Date;
  /** Cap on extra dates written as RDATE lines. */
  maxDates?: number;
}

/** Builds a valid iCalendar document for one event (multi-date programmes use RDATE). */
export function buildEventIcs(event: EventItem, options: IcsOptions): string {
  const { lang, now = new Date(), maxDates = 20 } = options;
  const title = (lang === "zh" ? event.titleC : event.titleE) || event.titleC || event.titleE;
  const altTitle = lang === "zh" ? event.titleE : event.titleC;
  const venueName = lang === "zh" ? event.venueNameC : event.venueNameE || event.venueNameC;
  const venueRoom = venueName;
  const descLines: string[] = [];
  if (altTitle) descLines.push(altTitle);
  const desc = (lang === "zh" ? event.descC : event.descE) || event.descC || event.descE;
  if (desc) descLines.push("", desc);
  const price = (lang === "zh" ? event.priceC : event.priceE) || event.priceC || event.priceE;
  if (price) descLines.push("", `${lang === "zh" ? "票價" : "Price"}: ${price}`);
  if (event.presenterC || event.presenterE) {
    descLines.push(`${lang === "zh" ? "主辦" : "Presenter"}: ${lang === "zh" ? event.presenterC : event.presenterE || event.presenterC}`);
  }
  if (event.enquiry) descLines.push(`${lang === "zh" ? "查詢" : "Enquiry"}: ${event.enquiry}`);
  if (event.urlC || event.urlE) descLines.push(`${lang === "zh" ? "詳情" : "Details"}: ${event.urlC || event.urlE}`);
  descLines.push("", "資料來源：康樂及文化事務署開放數據 / Source: LCSD Open Data");

  const first = event.occurrences.find((o) => o.date >= (event.nextDate ?? o.date)) ?? event.occurrences[0];
  const times = first?.times ?? [];
  const startTime = times[0];
  let dtstart: string;
  let dtend: string;
  if (startTime) {
    dtstart = `DTSTART;TZID=Asia/Hong_Kong:${icsLocalDateTime(first.date, startTime)}`;
    const [h, mi] = startTime.split(":").map(Number);
    const endHour = Math.min(h + 2, 23);
    dtend = `DTEND;TZID=Asia/Hong_Kong:${icsLocalDateTime(first.date, `${String(endHour).padStart(2, "0")}:${String(mi).padStart(2, "0")}`)}`;
  } else {
    dtstart = `DTSTART;VALUE=DATE:${first?.date.replace(/-/g, "") ?? "20260101"}`;
    dtend = `DTEND;VALUE=DATE:${first?.date.replace(/-/g, "") ?? "20260101"}`;
  }

  const extraDates = event.occurrences
    .filter((o) => o.date !== first?.date)
    .slice(0, maxDates)
    .map((o) => (startTime ? icsLocalDateTime(o.date, startTime) : o.date.replace(/-/g, "") + "T000000"));
  const rdates: string[] = [];
  if (extraDates.length) {
    const groups: string[][] = [];
    for (let i = 0; i < extraDates.length; i += 8) groups.push(extraDates.slice(i, i + 8));
    for (const g of groups) {
      rdates.push(
        startTime
          ? `RDATE;TZID=Asia/Hong_Kong:${g.join(",")}`
          : `RDATE;VALUE=DATE:${g.map((d) => d.slice(0, 8)).join(",")}`,
      );
    }
  }

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//EventPulse HK//LCSD Programmes//ZH-HK",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:EventPulse HK",
    "X-WR-TIMEZONE:Asia/Hong_Kong",
    "BEGIN:VTIMEZONE",
    "TZID:Asia/Hong_Kong",
    "BEGIN:STANDARD",
    "DTSTART:19700101T000000",
    "TZOFFSETFROM:+0800",
    "TZOFFSETTO:+0800",
    "TZNAME:HKT",
    "END:STANDARD",
    "END:VTIMEZONE",
    "BEGIN:VEVENT",
    `UID:eventpulse-${event.id}@eventpulse.hk`,
    `DTSTAMP:${dtStamp(now)}`,
    dtstart,
    dtend,
    ...rdates,
    `SUMMARY:${escapeText(title)}`,
    `LOCATION:${escapeText([venueRoom, event.address].filter(Boolean).join(", "))}`,
    `DESCRIPTION:${escapeText(descLines.join("\n"))}`,
    event.urlC || event.urlE ? `URL:${event.urlC || event.urlE}` : "",
    event.lat && event.lng ? `GEO:${event.lat};${event.lng}` : "",
    `CATEGORIES:${escapeText(event.genre)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean);

  return lines.map(foldLine).join("\r\n") + "\r\n";
}

export function icsFileName(event: EventItem, lang: Lang): string {
  const title = ((lang === "zh" ? event.titleC : event.titleE) || event.titleC)
    .replace(/[\\/:*?"<>|]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 60);
  return `eventpulse-${event.id}-${title || "event"}.ics`;
}
