import EventPulseApp from "@/components/EventPulseApp";
import type { FilterState, GenreId, Lang, RegionId, ViewId } from "@/lib/types";
import { getDataset } from "@/lib/lcsd";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type SearchParams = Record<string, string | string[] | undefined>;

function one(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

const GENRES = new Set([
  "music",
  "opera",
  "dance",
  "exhibition",
  "theatre",
  "film",
  "family",
  "workshop",
  "library",
  "variety",
  "talk",
  "other",
]);

function initialFrom(sp: SearchParams) {
  const lang: Lang = one(sp.lang) === "en" ? "en" : "zh";
  const rawView = one(sp.view);
  const view: ViewId = rawView === "calendar" || rawView === "map" ? rawView : "cards";
  const genreParam = one(sp.genre);
  const regionParam = one(sp.region);
  const filters: FilterState = {
    q: one(sp.q) ?? "",
    genre: (genreParam && GENRES.has(genreParam) ? genreParam : "all") as GenreId | "all",
    region: (["hk", "kln", "nt"].includes(regionParam ?? "") ? regionParam : "all") as RegionId | "all",
    district: one(sp.district) ?? "all",
    weekend: one(sp.weekend) === "1",
    free: one(sp.free) === "1",
    favourites: one(sp.saved) === "1",
  };
  return { lang, view, filters, eventId: one(sp.event) ?? null, day: one(sp.day) ?? null };
}

export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const dataset = await getDataset();
  return <EventPulseApp initialDataset={dataset} initial={initialFrom(sp)} />;
}
