export type Lang = "zh" | "en";

export type RegionId = "hk" | "kln" | "nt";

export type GenreId =
  | "music"
  | "opera"
  | "dance"
  | "exhibition"
  | "theatre"
  | "film"
  | "family"
  | "workshop"
  | "library"
  | "variety"
  | "talk"
  | "other";

export type ViewId = "cards" | "calendar" | "map";

export interface Venue {
  id: string;
  nameC: string;
  nameE: string;
  lat: number | null;
  lng: number | null;
  district: string | null;
  districtEn: string | null;
  region: RegionId | null;
  address: string | null;
}

export interface Occurrence {
  /** Calendar date in Hong Kong, YYYY-MM-DD */
  date: string;
  /** 24h times on that date, e.g. ["19:30"] */
  times: string[];
}

export interface EventItem {
  id: string;
  titleC: string;
  titleE: string;
  cat1: string;
  cat2: string;
  genre: GenreId;
  dateTextC: string;
  dateTextE: string;
  occurrences: Occurrence[];
  /** First listing date on or after the dataset's "today"; null when unparsed. */
  nextDate: string | null;
  lastDate: string | null;
  lat: number | null;
  lng: number | null;
  /** True when the programme repeats weekly inside a dated run. */
  recurring: boolean;
  spanStart: string | null;
  spanEnd: string | null;
  venueId: string;
  venueNameC: string;
  venueNameE: string;
  district: string | null;
  region: RegionId | null;
  address: string | null;
  priceC: string;
  priceE: string;
  isFree: boolean;
  descC: string;
  descE: string;
  urlC: string;
  urlE: string;
  ticketUrlC: string;
  ticketUrlE: string;
  enquiry: string;
  email: string;
  saleDate: string;
  ageLimitC: string;
  ageLimitE: string;
  presenterC: string;
  presenterE: string;
  remarkC: string;
  remarkE: string;
}

export interface DatasetMeta {
  source: "live" | "fallback";
  /** ISO instant of the LCSD / snapshot content we are serving. */
  updatedAt: string;
  /** Same instant formatted in Hong Kong wall-clock time. */
  updatedAtHKT: string;
  fetchedAt: number;
  eventCount: number;
  venueCount: number;
  note?: string;
}

export interface Dataset {
  events: EventItem[];
  venues: Venue[];
  meta: DatasetMeta;
  /** Hong Kong calendar date the dataset was prepared for, YYYY-MM-DD. */
  today: string;
}

export interface FilterState {
  q: string;
  genre: GenreId | "all";
  region: RegionId | "all";
  district: string | "all";
  weekend: boolean;
  free: boolean;
  favourites: boolean;
}
