import { occursWithin, weekendWindow } from "./dates";
import type { EventItem, FilterState, GenreId, RegionId } from "./types";

export const EMPTY_FILTERS: FilterState = {
  q: "",
  genre: "all",
  region: "all",
  district: "all",
  weekend: false,
  free: false,
  favourites: false,
};

function haystack(e: EventItem): string {
  return [e.titleC, e.titleE, e.presenterC, e.presenterE, e.venueNameC, e.venueNameE, e.district ?? ""]
    .join(" ")
    .toLowerCase();
}

export function matchesQuery(e: EventItem, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const tokens = q.split(/\s+/).filter(Boolean);
  const hay = haystack(e);
  return tokens.every((t) => hay.includes(t));
}

export function isThisWeekend(e: EventItem, today: string): boolean {
  const { start, end } = weekendWindow(today);
  if (occursWithin(e.occurrences, e.spanStart, e.spanEnd, e.recurring, start, end)) return true;
  // Programmes with no parsable dates are not claimed as weekend events.
  return false;
}

export function filterEvents(
  events: EventItem[],
  filters: FilterState,
  today: string,
  favourites?: Set<string>,
): EventItem[] {
  return events.filter((e) => {
    if (filters.genre !== "all" && e.genre !== filters.genre) return false;
    if (filters.region !== "all" && e.region !== (filters.region as RegionId)) return false;
    if (filters.district !== "all" && e.district !== filters.district) return false;
    if (filters.free && !e.isFree) return false;
    if (filters.weekend && !isThisWeekend(e, today)) return false;
    if (filters.favourites && !(favourites?.has(e.id) ?? false)) return false;
    if (!matchesQuery(e, filters.q)) return false;
    return true;
  });
}

export function sortByDate(events: EventItem[]): EventItem[] {
  return [...events].sort((a, b) => {
    if (a.nextDate && b.nextDate && a.nextDate !== b.nextDate) return a.nextDate < b.nextDate ? -1 : 1;
    if (a.nextDate && !b.nextDate) return -1;
    if (!a.nextDate && b.nextDate) return 1;
    return a.titleC.localeCompare(b.titleC, "zh-Hant");
  });
}

export function genreCounts(events: EventItem[], filters: FilterState, today: string, favourites?: Set<string>): Record<GenreId | "all", number> {
  const scoped = filterEvents(events, { ...filters, genre: "all" }, today, favourites);
  const counts = { all: scoped.length } as Record<GenreId | "all", number>;
  for (const e of scoped) counts[e.genre] = (counts[e.genre] ?? 0) + 1;
  return counts;
}

export function regionCounts(events: EventItem[], filters: FilterState, today: string, favourites?: Set<string>): Record<string, number> {
  const scoped = filterEvents(events, { ...filters, region: "all", district: "all" }, today, favourites);
  const counts: Record<string, number> = { all: scoped.length };
  for (const e of scoped) {
    const key = e.region ?? "unknown";
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

export function districtCounts(events: EventItem[], filters: FilterState, today: string, favourites?: Set<string>): Record<string, number> {
  const scoped = filterEvents(events, { ...filters, district: "all" }, today, favourites);
  const counts: Record<string, number> = { all: scoped.length };
  for (const e of scoped) {
    if (!e.district) continue;
    counts[e.district] = (counts[e.district] ?? 0) + 1;
  }
  return counts;
}

export function activeFilterCount(f: FilterState): number {
  return [f.genre !== "all", f.region !== "all", f.district !== "all", f.weekend, f.free, f.favourites, f.q.trim() !== ""].filter(Boolean).length;
}

export function eventsOnDate(events: EventItem[], iso: string): EventItem[] {
  return events.filter((e) => {
    if (e.occurrences.some((o) => o.date === iso)) return true;
    if (e.recurring && e.spanStart && e.spanEnd) return e.spanStart <= iso && e.spanEnd >= iso;
    return false;
  });
}

export function occurrenceTimesOn(e: EventItem, iso: string): string[] {
  return e.occurrences.find((o) => o.date === iso)?.times ?? [];
}
