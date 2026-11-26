import type { EventItem, Venue, RegionId } from "./types";

export interface VenueGroup {
  key: string;
  nameC: string;
  nameE: string;
  lat: number;
  lng: number;
  district: string | null;
  districtEn: string | null;
  region: RegionId | null;
  address: string | null;
  venueIds: string[];
  events: EventItem[];
  freeCount: number;
}

/** "沙田大會堂 (演奏廳)" → "沙田大會堂": halls of one building share a pin. */
export function venueBaseName(nameC: string, nameE: string): string {
  const base = (nameC || nameE).split(/[（(]/)[0].trim();
  return base || nameE || nameC;
}

export function groupEventsByVenue(events: EventItem[]): VenueGroup[] {
  const map = new Map<string, VenueGroup>();
  for (const event of events) {
    if (!event.lat || !event.lng) continue;
    const key = venueBaseName(event.venueNameC, event.venueNameE);
    const existing = map.get(key);
    if (existing) {
      existing.events.push(event);
      existing.venueIds.push(event.venueId);
      if (event.isFree) existing.freeCount += 1;
      continue;
    }
    map.set(key, {
      key,
      nameC: key,
      nameE: venueBaseName(event.venueNameE || event.venueNameC, event.venueNameC),
      lat: event.lat,
      lng: event.lng,
      district: event.district,
      districtEn: null,
      region: event.region,
      address: event.address,
      venueIds: [event.venueId],
      events: [event],
      freeCount: event.isFree ? 1 : 0,
    });
  }
  return Array.from(map.values())
    .map((g) => ({ ...g, venueIds: Array.from(new Set(g.venueIds)) }))
    .sort((a, b) => b.events.length - a.events.length);
}

export function venuesWithEvents(venues: Venue[], events: EventItem[]): Venue[] {
  const used = new Set(events.map((e) => e.venueId));
  return venues.filter((v) => used.has(v.id));
}
