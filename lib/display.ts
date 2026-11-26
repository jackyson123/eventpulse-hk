import { formatDate, timesLabel } from "./dates";
import type { EventItem, Lang } from "./types";

export function primaryTitle(e: EventItem, lang: Lang): string {
  return (lang === "zh" ? e.titleC : e.titleE) || e.titleC || e.titleE;
}

export function secondaryTitle(e: EventItem, lang: Lang): string {
  const alt = lang === "zh" ? e.titleE : e.titleC;
  return alt && alt !== primaryTitle(e, lang) ? alt : "";
}

export function venueLabel(e: EventItem, lang: Lang): string {
  return (lang === "zh" ? e.venueNameC : e.venueNameE) || e.venueNameC || e.venueNameE;
}

export function priceLabel(e: EventItem, lang: Lang): string {
  const raw = (lang === "zh" ? e.priceC : e.priceE) || e.priceC || e.priceE;
  if (e.isFree) return lang === "zh" ? "免費入場" : "Free";
  if (!raw) return lang === "zh" ? "票價未註明" : "Price not listed";
  return raw;
}

export function dateLine(e: EventItem, lang: Lang, today: string): string {
  if (!e.nextDate) return lang === "zh" ? "日期待定" : "Date TBC";
  const times = e.occurrences.find((o) => o.date === e.nextDate)?.times ?? [];
  const when = e.nextDate === today ? (lang === "zh" ? "今天" : "Today") : formatDate(e.nextDate, lang);
  return times.length ? `${when} · ${timesLabel(times, lang)}` : when;
}

export function dateSummary(e: EventItem, lang: Lang): string {
  if (!e.occurrences.length) {
    const raw = (lang === "zh" ? e.dateTextC : e.dateTextE) || e.dateTextC || e.dateTextE;
    return raw;
  }
  const first = e.occurrences[0];
  const last = e.occurrences[e.occurrences.length - 1];
  if (first.date === last.date) {
    return `${formatDate(first.date, lang, "long")}${first.times.length ? ` · ${timesLabel(first.times, lang)}` : ""}`;
  }
  const range =
    lang === "zh"
      ? `${formatDate(first.date, lang, "long")} — ${formatDate(last.date, lang, "long")}`
      : `${formatDate(first.date, lang, "long")} — ${formatDate(last.date, lang, "long")}`;
  const count = e.occurrences.length;
  const countLabel = lang === "zh" ? `共 ${count} 個場次` : `${count} dates`;
  return `${range} · ${countLabel}`;
}

export function hostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function isUrbtix(url: string): boolean {
  return /urbtix/i.test(url);
}

export function priceIsFree(e: EventItem): boolean {
  return e.isFree;
}

export function totalOccurrences(e: EventItem): number {
  return e.occurrences.length;
}
