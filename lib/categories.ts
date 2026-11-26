import type { GenreId, Lang, RegionId } from "./types";

interface GenreMeta {
  zh: string;
  en: string;
  color: string;
  pale: string;
}

/**
 * Genre groups used by the filter rail and the map/card accents.
 * Every LCSD second-level category code present in events.xml is mapped to exactly
 * one group; see CAT2_TO_GENRE.
 */
export const GENRES: Record<GenreId, GenreMeta> = {
  music: { zh: "音樂", en: "Music", color: "#B45309", pale: "#FBF1E4" },
  opera: { zh: "戲曲", en: "Chinese Opera", color: "#9F1239", pale: "#FBEBEF" },
  dance: { zh: "舞蹈", en: "Dance", color: "#A21CAF", pale: "#F8EBFA" },
  exhibition: { zh: "展覽", en: "Exhibition", color: "#4338CA", pale: "#EDEDFB" },
  theatre: { zh: "戲劇", en: "Theatre", color: "#0F766E", pale: "#E7F5F3" },
  film: { zh: "電影", en: "Film", color: "#334155", pale: "#EEF1F5" },
  family: { zh: "親子", en: "Family", color: "#EA580C", pale: "#FDF0E8" },
  workshop: { zh: "工作坊", en: "Workshop", color: "#4D7C0F", pale: "#F1F6E6" },
  library: { zh: "圖書館", en: "Library", color: "#0369A1", pale: "#E9F3FB" },
  variety: { zh: "綜合表演", en: "Variety", color: "#7E22CE", pale: "#F5ECFC" },
  talk: { zh: "講座", en: "Talk", color: "#78350F", pale: "#F7EFE6" },
  other: { zh: "其他", en: "Others", color: "#57534E", pale: "#F2F1EF" },
};

/** Official LCSD second-level categories (data dictionary) mapped onto the genre groups. */
const CAT2_TO_GENRE: Record<string, GenreId> = {
  inc4sc1: "music", // Music
  inc4sc2: "opera", // Chinese Opera
  inc4sc3: "dance", // Dance
  inc4sc4: "exhibition", // Exhibition
  inc4sc5: "film", // Film
  inc4sc6: "theatre", // Theatre
  inc4sc7: "variety", // Multi-Arts
  inc4sc8: "variety", // Others
  inc4sc9: "music", // Pop Concerts
  inc4sc10: "music", // Festivals
  inc4sc11: "family", // Family Entertainment
  inc4sc12: "variety", // Variety Shows
  inc4sc13: "workshop", // Audience Building Activities
  inc4sc14: "workshop", // Workshop / Course
  inc6sc1: "exhibition", // Heritage & Museums Programme
  inc7sc1: "family", // children's story time and reading activities
  inc7sc2: "library", // digital resources & self-service sessions
  inc7sc3: "exhibition", // library exhibitions
  inc7sc5: "workshop", // library workshops
  inc7sc6: "talk", // library talks
  inc7sc8: "library", // library extension activities
  inc9sc2: "variety", // performing arts under free entertainment programmes
  inc9sc3: "variety", // community arts programmes
};

/** Second-level labels straight from the LCSD data dictionary where they are published. */
const CAT2_LABEL: Record<string, { zh: string; en: string }> = {
  inc4sc1: { zh: "音樂", en: "Music" },
  inc4sc2: { zh: "中國戲曲", en: "Chinese Opera" },
  inc4sc3: { zh: "舞蹈", en: "Dance" },
  inc4sc4: { zh: "展覽", en: "Exhibition" },
  inc4sc5: { zh: "電影", en: "Film" },
  inc4sc6: { zh: "戲劇", en: "Theatre" },
  inc4sc7: { zh: "跨媒體藝術", en: "Multi-Arts" },
  inc4sc8: { zh: "其他", en: "Others" },
  inc4sc9: { zh: "流行音樂會", en: "Pop Concerts" },
  inc4sc10: { zh: "藝術節", en: "Festivals" },
  inc4sc11: { zh: "合家歡節目", en: "Family Entertainment" },
  inc4sc12: { zh: "綜合表演", en: "Variety Shows" },
  inc4sc13: { zh: "觀眾拓展活動", en: "Audience Building Activities" },
  inc4sc14: { zh: "工作坊／課程", en: "Workshop / Course" },
  inc6sc1: { zh: "文物及博物館活動", en: "Heritage & Museums Programme" },
  inc7sc1: { zh: "圖書館兒童閱讀活動", en: "Library Children's Reading Activities" },
  inc7sc2: { zh: "數碼資源及自助服務", en: "Digital Resources & Self-service" },
  inc7sc3: { zh: "圖書館展覽", en: "Library Exhibitions" },
  inc7sc5: { zh: "圖書館工作坊", en: "Library Workshops" },
  inc7sc6: { zh: "圖書館講座", en: "Library Talks" },
  inc7sc8: { zh: "圖書館推廣活動", en: "Library Extension Activities" },
  inc9sc2: { zh: "免費演藝節目", en: "Free Performing Arts Programmes" },
  inc9sc3: { zh: "社區演藝計劃", en: "Community Arts Programmes" },
};

/** First-level categories, official names. */
export const CAT1_LABEL: Record<string, { zh: string; en: string }> = {
  inc4: { zh: "表演藝術及電影", en: "Cultural Presentations & Film" },
  inc7: { zh: "香港公共圖書館推廣活動", en: "HK Public Libraries Extension Activities" },
  inc9: { zh: "全港性節慶及免費文娛節目", en: "Territory-wide & Free Entertainment" },
  inc6: { zh: "文物及博物館活動", en: "Heritage & Museums Programme" },
};

export function genreFor(cat2: string, cat1: string): GenreId {
  const code = (cat2 || "").toLowerCase().trim();
  if (CAT2_TO_GENRE[code]) return CAT2_TO_GENRE[code];
  const first = (cat1 || "").toLowerCase().trim();
  if (first === "inc7") return "library";
  if (first === "inc9") return "variety";
  if (first === "inc6") return "exhibition";
  return "other";
}

export function genreLabel(genre: GenreId, lang: Lang): string {
  return GENRES[genre][lang];
}

export function categoryLabel(cat2: string, cat1: string, lang: Lang): string {
  const code = (cat2 || "").toLowerCase().trim();
  if (CAT2_LABEL[code]) return CAT2_LABEL[code][lang];
  const g = genreFor(cat2, cat1);
  return GENRES[g][lang];
}

export function cat1Label(cat1: string, lang: Lang): string {
  return CAT1_LABEL[(cat1 || "").toLowerCase().trim()]?.[lang] ?? "";
}

export const GENRE_ORDER: GenreId[] = [
  "music",
  "exhibition",
  "theatre",
  "dance",
  "opera",
  "film",
  "family",
  "workshop",
  "talk",
  "library",
  "variety",
  "other",
];

export const DISTRICTS: { id: string; zh: string; en: string; region: RegionId }[] = [
  { id: "中西區", zh: "中西區", en: "Central & Western", region: "hk" },
  { id: "灣仔區", zh: "灣仔區", en: "Wan Chai", region: "hk" },
  { id: "東區", zh: "東區", en: "Eastern", region: "hk" },
  { id: "南區", zh: "南區", en: "Southern", region: "hk" },
  { id: "油尖旺區", zh: "油尖旺區", en: "Yau Tsim Mong", region: "kln" },
  { id: "深水埗區", zh: "深水埗區", en: "Sham Shui Po", region: "kln" },
  { id: "九龍城區", zh: "九龍城區", en: "Kowloon City", region: "kln" },
  { id: "黃大仙區", zh: "黃大仙區", en: "Wong Tai Sin", region: "kln" },
  { id: "觀塘區", zh: "觀塘區", en: "Kwun Tong", region: "kln" },
  { id: "葵青區", zh: "葵青區", en: "Kwai Tsing", region: "nt" },
  { id: "荃灣區", zh: "荃灣區", en: "Tsuen Wan", region: "nt" },
  { id: "屯門區", zh: "屯門區", en: "Tuen Mun", region: "nt" },
  { id: "元朗區", zh: "元朗區", en: "Yuen Long", region: "nt" },
  { id: "北區", zh: "北區", en: "North", region: "nt" },
  { id: "大埔區", zh: "大埔區", en: "Tai Po", region: "nt" },
  { id: "沙田區", zh: "沙田區", en: "Sha Tin", region: "nt" },
  { id: "西貢區", zh: "西貢區", en: "Sai Kung", region: "nt" },
  { id: "離島區", zh: "離島區", en: "Islands", region: "nt" },
];

export const REGIONS: { id: RegionId; zh: string; en: string }[] = [
  { id: "hk", zh: "港島", en: "Hong Kong Island" },
  { id: "kln", zh: "九龍", en: "Kowloon" },
  { id: "nt", zh: "新界", en: "New Territories" },
];

export function regionForDistrict(district: string | null): RegionId | null {
  if (!district) return null;
  return DISTRICTS.find((d) => d.id === district)?.region ?? null;
}

export function districtLabel(district: string | null, lang: Lang): string {
  if (!district) return "";
  const d = DISTRICTS.find((x) => x.id === district);
  return d ? d[lang] : district;
}
