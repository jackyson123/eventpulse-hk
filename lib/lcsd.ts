import fs from "node:fs/promises";
import path from "node:path";
import { XMLParser } from "fast-xml-parser";
import { genreFor, regionForDistrict } from "./categories";
import { firstUpcoming, hkStamp, parseLcsdDates, todayInHK } from "./dates";
import type { Dataset, DatasetMeta, EventItem, Venue } from "./types";
import venueMetaJson from "@/data/venue-meta.json";

const EVENTS_URL = "https://www.lcsd.gov.hk/datagovhk/event/events.xml";
const VENUES_URL = "https://www.lcsd.gov.hk/datagovhk/event/venues.xml";
const TTL_MS = 5 * 60 * 1000;

type VenueMeta = {
  nameC: string;
  nameE: string;
  lat: number | null;
  lng: number | null;
  district: string | null;
  districtEn?: string | null;
  address: string | null;
  source?: string;
};

const venueMeta = venueMetaJson as Record<string, VenueMeta>;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@",
  trimValues: true,
  parseTagValue: false,
  processEntities: true,
});

function text(node: unknown, key: string): string {
  if (!node || typeof node !== "object") return "";
  const v = (node as Record<string, unknown>)[key];
  if (v == null) return "";
  if (typeof v === "string") return v.trim();
  if (typeof v === "number") return String(v);
  if (typeof v === "object" && "#text" in (v as Record<string, unknown>)) {
    return String((v as Record<string, string>)["#text"] ?? "").trim();
  }
  return "";
}

function asArray<T>(v: T | T[] | undefined): T[] {
  if (v == null) return [];
  return Array.isArray(v) ? v : [v];
}

export function parseVenuesXml(xml: string): Venue[] {
  const doc = parser.parse(xml);
  const nodes = asArray<Record<string, unknown>>(doc?.venues?.venue);
  return nodes.map((n) => {
    const id = String((n as Record<string, string>)["@id"] ?? "");
    const meta = venueMeta[id];
    const nameC = text(n, "venuec") || meta?.nameC || "";
    const nameE = text(n, "venuee") || meta?.nameE || "";
    const officialLat = Number(text(n, "latitude"));
    const officialLng = Number(text(n, "longitude"));
    const lat = Number.isFinite(officialLat) && officialLat !== 0 ? officialLat : (meta?.lat ?? null);
    const lng = Number.isFinite(officialLng) && officialLng !== 0 ? officialLng : (meta?.lng ?? null);
    const district = meta?.district ?? null;
    return {
      id,
      nameC,
      nameE,
      lat,
      lng,
      district,
      districtEn: meta?.districtEn ?? null,
      region: regionForDistrict(district),
      address: meta?.address ?? null,
    };
  });
}

export function parseEventsXml(xml: string, venues: Venue[], today: string): EventItem[] {
  const doc = parser.parse(xml);
  const nodes = asArray<Record<string, unknown>>(doc?.events?.event);
  const venueById = new Map(venues.map((v) => [v.id, v]));
  const items: EventItem[] = [];

  for (const n of nodes) {
    const id = String((n as Record<string, string>)["@id"] ?? "").trim();
    if (!id) continue;
    const titleC = (text(n, "titlec") || text(n, "titlee")).replace(/\s+/g, " ").trim();
    const titleE = text(n, "titlee").replace(/\s+/g, " ").trim();
    const cat1 = text(n, "cat1").toLowerCase();
    const cat2 = text(n, "cat2").toLowerCase();
    const dateTextC = text(n, "predateC");
    const dateTextE = text(n, "predateE");
    const parsed = parseLcsdDates(dateTextC || dateTextE);
    const venueId = text(n, "venueid");
    const venue = venueById.get(venueId) ?? null;
    const priceC = text(n, "pricec");
    const priceE = text(n, "pricee");
    const isFree = /免費|free/i.test(priceC) || /^free\b|free (entry|admission|activities)/i.test(priceE);

    items.push({
      id,
      titleC,
      titleE,
      cat1,
      cat2,
      genre: genreFor(cat2, cat1),
      dateTextC,
      dateTextE,
      occurrences: parsed.occurrences,
      nextDate: firstUpcoming(parsed.occurrences, today),
      lastDate: parsed.spanEnd ?? parsed.occurrences.at(-1)?.date ?? null,
      lat: venue?.lat ?? null,
      lng: venue?.lng ?? null,
      recurring: parsed.recurring,
      spanStart: parsed.spanStart,
      spanEnd: parsed.spanEnd,
      venueId,
      venueNameC: venue?.nameC ?? "",
      venueNameE: venue?.nameE ?? "",
      district: venue?.district ?? null,
      region: venue?.region ?? null,
      address: venue?.address ?? null,
      priceC,
      priceE,
      isFree,
      descC: text(n, "descc"),
      descE: text(n, "desce"),
      urlC: text(n, "urlc"),
      urlE: text(n, "urle"),
      ticketUrlC: text(n, "tagenturlc"),
      ticketUrlE: text(n, "tagenturle"),
      enquiry: text(n, "enquiry"),
      email: text(n, "email"),
      saleDate: text(n, "saledate"),
      ageLimitC: text(n, "agelimitc"),
      ageLimitE: text(n, "agelimite"),
      presenterC: text(n, "presenterorgc"),
      presenterE: text(n, "presenterorge"),
      remarkC: text(n, "remarkc"),
      remarkE: text(n, "remarke"),
    });
  }
  return items;
}

export function buildDataset(
  eventsXml: string,
  venuesXml: string,
  meta: Omit<DatasetMeta, "eventCount" | "venueCount">,
): Dataset {
  const today = todayInHK();
  const venues = parseVenuesXml(venuesXml);
  const events = parseEventsXml(eventsXml, venues, today);
  return {
    events,
    venues,
    today,
    meta: {
      ...meta,
      eventCount: events.length,
      venueCount: venues.filter((v) => events.some((e) => e.venueId === v.id)).length,
    },
  };
}

async function fetchXml(url: string, marker: string): Promise<string> {
  const res = await fetch(url, {
    cache: "no-store",
    headers: { "User-Agent": "EventPulseHK/1.0 (LCSD open data reader)" },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`${url} responded ${res.status}`);
  const body = await res.text();
  if (!body.includes(marker)) throw new Error(`${url} returned an unexpected payload`);
  return body;
}

type Cache = { dataset: Dataset; at: number };
let cache: Cache | null = null;
let inflight: Promise<Dataset> | null = null;

async function loadLive(): Promise<Dataset> {
  const [eventsXml, venuesXml] = await Promise.all([fetchXml(EVENTS_URL, "<event"), fetchXml(VENUES_URL, "<venue")]);
  const now = new Date();
  return buildDataset(eventsXml, venuesXml, {
    source: "live",
    updatedAt: now.toISOString(),
    updatedAtHKT: hkStamp(now),
    fetchedAt: now.getTime(),
  });
}

async function loadSnapshot(note: string): Promise<Dataset> {
  const dir = path.join(process.cwd(), "data");
  const [eventsXml, venuesXml, metaRaw] = await Promise.all([
    fs.readFile(path.join(dir, "events.xml"), "utf8"),
    fs.readFile(path.join(dir, "venues.xml"), "utf8"),
    fs.readFile(path.join(dir, "snapshot-meta.json"), "utf8").catch(() => "{}"),
  ]);
  const snapshotMeta = JSON.parse(metaRaw) as { capturedAt?: string; capturedAtHKT?: string };
  const captured = snapshotMeta.capturedAt ? new Date(snapshotMeta.capturedAt) : new Date();
  return buildDataset(eventsXml, venuesXml, {
    source: "fallback",
    updatedAt: captured.toISOString(),
    updatedAtHKT: snapshotMeta.capturedAtHKT ?? hkStamp(captured),
    fetchedAt: Date.now(),
    note,
  });
}

export async function getDataset(options: { force?: boolean } = {}): Promise<Dataset> {
  const fresh = cache && Date.now() - cache.at < TTL_MS;
  if (!options.force && fresh && cache) return cache.dataset;
  if (inflight) return inflight;

  inflight = (async () => {
    try {
      const dataset = await loadLive();
      cache = { dataset, at: Date.now() };
      return dataset;
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      if (cache) {
        const stale: Dataset = {
          ...cache.dataset,
          today: todayInHK(),
          meta: { ...cache.dataset.meta, note: reason },
        };
        return stale;
      }
      try {
        const snapshot = await loadSnapshot(reason);
        cache = { dataset: snapshot, at: Date.now() };
        return snapshot;
      } catch {
        throw new Error(`LCSD data unavailable: ${reason}`);
      }
    } finally {
      inflight = null;
    }
  })();

  return inflight;
}

/** Test hook. */
export function __clearCache() {
  cache = null;
  inflight = null;
}

export function venueGroupKey(nameC: string, nameE: string): string {
  const base = (nameC || nameE).split(/[（(]/)[0].trim();
  return base || nameE || nameC;
}
