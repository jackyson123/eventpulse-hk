// Refreshes the bundled LCSD snapshot that the app falls back to when lcsd.gov.hk is unreachable.
// Usage: npm run snapshot
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const DATA = path.join(ROOT, "data");

const TARGETS = [
  { url: "https://www.lcsd.gov.hk/datagovhk/event/events.xml", file: "events.xml", must: "<event" },
  { url: "https://www.lcsd.gov.hk/datagovhk/event/venues.xml", file: "venues.xml", must: "<venue" },
];

function hkStamp(date) {
  const datePart = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Hong_Kong",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  const timePart = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Hong_Kong",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
  return `${datePart} ${timePart} HKT`;
}

const meta = {};
await fs.mkdir(DATA, { recursive: true });
for (const t of TARGETS) {
  const res = await fetch(t.url, { headers: { "User-Agent": "EventPulseHK/1.0 (LCSD open data reader)" } });
  if (!res.ok) throw new Error(`${t.url} responded ${res.status}`);
  const body = await res.text();
  if (!body.includes(t.must)) throw new Error(`${t.url} did not return the expected XML`);
  await fs.writeFile(path.join(DATA, t.file), body, "utf8");
  console.log(`saved data/${t.file} (${(body.length / 1024).toFixed(0)} KB)`);
}

const now = new Date();
meta.capturedAt = now.toISOString();
meta.capturedAtHKT = hkStamp(now);
meta.source = TARGETS.map((t) => t.url);
await fs.writeFile(path.join(DATA, "snapshot-meta.json"), JSON.stringify(meta, null, 2) + "\n");
console.log(`saved data/snapshot-meta.json (${meta.capturedAtHKT})`);
