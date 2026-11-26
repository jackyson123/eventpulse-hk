// Builds data/venue-meta.json: coordinates, address and district for every LCSD venue.
// Coordinates come from LCSD venues.xml when present; the rest (and every address /
// district) come from OpenStreetMap Nominatim, cached in scripts/.geocode-cache.json.
import fs from "node:fs";
import path from "node:path";
import { XMLParser } from "fast-xml-parser";

const ROOT = process.cwd();
const CACHE_FILE = path.join(ROOT, "scripts/.geocode-cache.json");
const OUT_FILE = path.join(ROOT, "data/venue-meta.json");
const UA = "EventPulseHK/1.0 (https://github.com/jackyson123/eventpulse-hk)";

const DISTRICT_EN = {
  中西區: "Central & Western",
  灣仔區: "Wan Chai",
  東區: "Eastern",
  南區: "Southern",
  油尖旺區: "Yau Tsim Mong",
  深水埗區: "Sham Shui Po",
  九龍城區: "Kowloon City",
  黃大仙區: "Wong Tai Sin",
  觀塘區: "Kwun Tong",
  葵青區: "Kwai Tsing",
  荃灣區: "Tsuen Wan",
  屯門區: "Tuen Mun",
  元朗區: "Yuen Long",
  北區: "North",
  大埔區: "Tai Po",
  沙田區: "Sha Tin",
  西貢區: "Sai Kung",
  離島區: "Islands",
};

// OSM occasionally returns a sub-area name that is not one of the 18 districts.
const DISTRICT_ALIASES = {
  九龍城: "九龍城區",
  觀塘: "觀塘區",
  油尖旺: "油尖旺區",
  深水埗: "深水埗區",
  黃大仙: "黃大仙區",
  灣仔: "灣仔區",
  中西: "中西區",
  東區: "東區",
  南區: "南區",
  葵青: "葵青區",
  荃灣: "荃灣區",
  屯門: "屯門區",
  元朗: "元朗區",
  北: "北區",
  大埔: "大埔區",
  沙田: "沙田區",
  西貢: "西貢區",
  離島: "離島區",
};

// Venues whose OSM result is unreliable or ambiguous; coordinates/address are checked by hand.
const MANUAL = {
  // 香港文化中心
  "50110014": { district: "油尖旺區", address: "九龍尖沙咀梳士巴利道10號" },
};

// "XX區內場地" means "venues across the district": keep the district, but do not plot a pin.
const DISTRICT_VENUES = {
  8331: "中西區",
  8332: "東區",
  8333: "南區",
  8334: "灣仔區",
  8336: "觀塘區",
  8339: "油尖旺區",
  8341: "葵青區",
  8342: "北區",
  8343: "西貢區",
  8344: "沙田區",
  8345: "大埔區",
  8346: "荃灣區",
  8347: "屯門區",
  8348: "元朗區",
};
for (const [id, district] of Object.entries(DISTRICT_VENUES)) {
  MANUAL[id] = { district, address: `${district.replace("區", "")}區內多個場地`, lat: null, lng: null };
}

const cache = fs.existsSync(CACHE_FILE) ? JSON.parse(fs.readFileSync(CACHE_FILE, "utf8")) : {};

function saveCache() {
  fs.mkdirSync(path.dirname(CACHE_FILE), { recursive: true });
  fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 1));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function nom(url) {
  if (cache[url]) return cache[url];
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" } });
    if (res.ok) {
      const json = await res.json();
      cache[url] = json;
      saveCache();
      await sleep(1100);
      return json;
    }
    if (res.status === 429 || res.status >= 500) {
      await sleep(3000 * (attempt + 1));
      continue;
    }
    throw new Error(`nominatim ${res.status} for ${url}`);
  }
  throw new Error(`nominatim failed for ${url}`);
}

function pickDistrict(addr, displayName) {
  const candidates = [
    addr?.city_district,
    addr?.district,
    addr?.county,
    addr?.state_district,
    addr?.borough,
  ].filter(Boolean);
  const all = [...candidates.map(String), ...String(displayName || "").split(",").map((s) => s.trim())];
  for (const key of all) {
    if (DISTRICT_EN[key]) return key;
    if (DISTRICT_ALIASES[key]) return DISTRICT_ALIASES[key];
  }
  for (const part of all) {
    for (const m of part.matchAll(/([\u4e00-\u9fff]{1,3}區)/g)) {
      if (DISTRICT_EN[m[1]]) return m[1];
      if (DISTRICT_ALIASES[m[1]]) return DISTRICT_ALIASES[m[1]];
    }
  }
  return null;
}

function shortAddress(addr, displayName) {
  if (addr) {
    const street = [addr.road, addr.house_number].filter(Boolean).join("");
    const locality = addr.suburb || addr.neighbourhood || addr.quarter || addr.village || "";
    const parts = [];
    if (addr.house_number && addr.road) parts.push(`${addr.road}${addr.house_number}號`);
    else if (addr.road) parts.push(addr.road);
    else if (street) parts.push(street);
    if (locality && locality !== addr.road) parts.push(locality);
    if (parts.length) return parts.join(", ");
  }
  const name = String(displayName || "").split(",").slice(1, 4).join(",").trim();
  return name;
}

async function main() {
  const res = await fetch("https://www.lcsd.gov.hk/datagovhk/event/venues.xml", {
    headers: { "User-Agent": UA },
  });
  const xml = await res.text();
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@", trimValues: true });
  const doc = parser.parse(xml);
  const venues = doc.venues.venue;

  const out = {};
  let i = 0;
  for (const v of venues) {
    i++;
    const id = String(v["@id"]);
    const nameC = v.venuec || "";
    const nameE = v.venuee || "";
    let lat = v.latitude ? Number(v.latitude) : null;
    let lng = v.longitude ? Number(v.longitude) : null;
    let source = lat && lng ? "lcsd" : "osm";

    if (MANUAL[id] && MANUAL[id].lat === null) {
      out[id] = {
        nameC,
        nameE,
        lat: null,
        lng: null,
        district: MANUAL[id].district,
        districtEn: DISTRICT_EN[MANUAL[id].district] ?? null,
        address: MANUAL[id].address,
        source: "manual",
      };
      continue;
    }

    if (!lat || !lng) {
      const q = encodeURIComponent(`${nameC}, Hong Kong`);
      const found = await nom(
        `https://nominatim.openstreetmap.org/search?q=${q}&format=jsonv2&limit=1&addressdetails=1&accept-language=zh-Hant`,
      );
      if (found?.length) {
        lat = Number(found[0].lat);
        lng = Number(found[0].lon);
      } else {
        const q2 = encodeURIComponent(`${nameE}, Hong Kong`);
        const found2 = await nom(
          `https://nominatim.openstreetmap.org/search?q=${q2}&format=jsonv2&limit=1&addressdetails=1&accept-language=zh-Hant`,
        );
        if (found2?.length) {
          lat = Number(found2[0].lat);
          lng = Number(found2[0].lon);
        }
      }
      if (!lat || !lng) {
        const baseC = nameC.split(/[（(]/)[0].trim();
        const baseE = nameE.split(/[（(]/)[0].trim();
        for (const term of [baseC, baseE]) {
          if (!term) continue;
          const q3 = encodeURIComponent(`${term}, Hong Kong`);
          const found3 = await nom(
            `https://nominatim.openstreetmap.org/search?q=${q3}&format=jsonv2&limit=1&addressdetails=1&accept-language=zh-Hant`,
          );
          if (found3?.length) {
            lat = Number(found3[0].lat);
            lng = Number(found3[0].lon);
            break;
          }
        }
      }
      if (!lat || !lng) {
        console.warn(`! no coordinates for ${id} ${nameC} / ${nameE}`);
        out[id] = { nameC, nameE, lat: null, lng: null, district: null, address: null, source: "missing" };
        continue;
      }
    }

    const rev = await nom(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=jsonv2&zoom=18&addressdetails=1&accept-language=zh-Hant`,
    );
    const addr = rev?.address || {};
    let district = pickDistrict(addr, rev?.display_name);
    let address = shortAddress(addr, rev?.display_name);
    const manual = MANUAL[id];
    if (manual?.district) district = manual.district;
    if (manual?.address) address = manual.address;

    out[id] = {
      nameC,
      nameE,
      lat,
      lng,
      district,
      districtEn: district ? DISTRICT_EN[district] : null,
      address,
      source,
    };
    if (i % 10 === 0) console.log(`${i}/${venues.length} …`);
  }

  fs.mkdirSync(path.join(ROOT, "data"), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(out, null, 1) + "\n");
  const missing = Object.entries(out).filter(([, v]) => !v.lat || !v.district);
  console.log(`wrote ${OUT_FILE}: ${Object.keys(out).length} venues, ${missing.length} incomplete`);
  for (const [id, v] of missing) console.log("  incomplete:", id, v.nameC, v.district);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
