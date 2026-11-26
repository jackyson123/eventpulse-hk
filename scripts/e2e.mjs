// End-to-end checks for EventPulse HK against a production build.
//   npm run build && npm run e2e
// Requires Playwright (npm i -D playwright). Set PLAYWRIGHT_MODULE to import a copy
// from elsewhere, E2E_BASE to test an already-running server, SHOT_DIR to choose
// where screenshots land (default ./docs).
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";

const PORT = Number(process.env.PORT || 3412);
const BASE = process.env.E2E_BASE || `http://127.0.0.1:${PORT}/`;
const SHOT_DIR = process.env.SHOT_DIR || path.join(process.cwd(), "docs");
fs.mkdirSync(SHOT_DIR, { recursive: true });

async function loadChromium() {
  try {
    return (await import("playwright")).chromium;
  } catch {
    /* fall through */
  }
  if (process.env.PLAYWRIGHT_MODULE) {
    const mod = await import(process.env.PLAYWRIGHT_MODULE);
    return (mod.chromium ?? mod.default?.chromium);
  }
  throw new Error("Playwright not found. Install it with: npm i -D playwright");
}

const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(`${ok ? "✓" : "✗"} ${name}${detail ? ` — ${detail}` : ""}`);
}

async function waitForServer(url, timeoutMs = 60000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
      if (res.ok) return true;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 700));
  }
  return false;
}

let server = null;
if (!process.env.E2E_BASE) {
  server = spawn(process.execPath, [path.join("node_modules", "next", "dist", "bin", "next"), "start", "-p", String(PORT)], {
    stdio: ["ignore", "pipe", "pipe"],
  });
  server.stdout.on("data", () => {});
  server.stderr.on("data", (d) => process.stderr.write(d));
  const up = await waitForServer(BASE);
  if (!up) {
    console.error("server did not start");
    server.kill();
    process.exit(1);
  }
}

const chromium = await loadChromium();
const browser = await chromium.launch({ headless: true });

function watch(page, bucket) {
  page.on("console", (m) => {
    if (m.type() === "error") bucket.console.push(m.text());
  });
  page.on("pageerror", (e) => bucket.pageErrors.push(e.message));
  page.on("requestfailed", (req) => {
    bucket.failed.push(`${req.method()} ${req.url()} — ${req.failure()?.errorText ?? "failed"}`);
  });
  page.on("response", (res) => {
    if (res.status() >= 400 && res.url().startsWith(BASE)) bucket.badStatus.push(`${res.status()} ${res.url()}`);
  });
}

const overflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

const viewports = [
  { label: "desktop", width: 1440, height: 900, columns: 3, shot: "eventpulse-hk-desktop.png" },
  { label: "tablet", width: 980, height: 1400, columns: 2, shot: "eventpulse-hk-980.png" },
  { label: "mobile", width: 390, height: 844, columns: 1, shot: "eventpulse-hk-mobile.png" },
];

for (const vp of viewports) {
  const ctx = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: 2,
    locale: "zh-HK",
    acceptDownloads: true,
  });
  const page = await ctx.newPage();
  const bucket = { console: [], pageErrors: [], failed: [], badStatus: [] };
  watch(page, bucket);

  await page.goto(BASE, { waitUntil: "networkidle", timeout: 90000 });
  await page.waitForSelector('[data-testid="event-card"]', { timeout: 30000 });
  await page.waitForTimeout(400);

  check(`${vp.label}: no console errors`, bucket.console.length === 0, bucket.console.slice(0, 2).join(" | "));
  check(`${vp.label}: no page errors`, bucket.pageErrors.length === 0, bucket.pageErrors.join(" | "));
  check(`${vp.label}: no failed requests`, bucket.failed.length === 0, bucket.failed.slice(0, 2).join(" | "));
  check(`${vp.label}: no 4xx/5xx from the app`, bucket.badStatus.length === 0, bucket.badStatus.join(" | "));
  check(`${vp.label}: no horizontal overflow`, (await overflow(page)) <= 1, `overflow=${await overflow(page)}px`);

  const cards = page.locator('[data-testid="event-card"]');
  const cardCount = await cards.count();
  check(`${vp.label}: programme cards render`, cardCount >= 6, `cards=${cardCount}`);

  const xs = await page.evaluate(() =>
    Array.from(document.querySelectorAll('[data-testid="event-card"]'))
      .slice(0, 6)
      .map((el) => Math.round(el.getBoundingClientRect().left)),
  );
  const columns = new Set(xs).size;
  check(`${vp.label}: ${vp.columns}-column card grid`, columns === vp.columns, `columns=${columns}`);

  const brand = await page.locator("h1").first().innerText();
  check(`${vp.label}: masthead visible`, brand.includes("香港藝文活動通"), brand.replace(/\n/g, " "));

  const source = await page.getAttribute('[data-testid="source-status"]', "data-source");
  check(`${vp.label}: data source declared`, source === "live" || source === "fallback", `source=${source}`);

  await page.screenshot({ path: path.join(SHOT_DIR, vp.shot) });

  if (vp.label === "desktop") {
    // ---- search
    const before = await page.locator('[data-testid="result-count"]').innerText();
    await page.fill('[data-testid="search-input"]', "粵劇");
    await page.waitForTimeout(500);
    const after = await page.locator('[data-testid="result-count"]').innerText();
    check("search narrows results", Number(after.replace(/,/g, "")) < Number(before.replace(/,/g, "")), `${before} → ${after}`);
    check("search reflected in URL", page.url().includes("q=") || page.url().includes("q=%"), page.url());
    await page.fill('[data-testid="search-input"]', "");
    await page.waitForTimeout(300);

    // ---- genre chip
    await page.click('[data-testid="genre-music"]');
    await page.waitForTimeout(400);
    const genres = await page.locator('[data-testid="event-card"]').evaluateAll((els) =>
      els.slice(0, 8).map((el) => el.getAttribute("data-genre")),
    );
    check("genre filter only shows that genre", genres.length > 0 && genres.every((g) => g === "music"), genres.join(","));
    check("genre filter is in URL", page.url().includes("genre=music"), page.url());

    // ---- free filter
    await page.click('[data-testid="genre-music"]');
    await page.click('[data-testid="filter-free"]');
    await page.waitForTimeout(400);
    const freeFlags = await page.locator('[data-testid="event-card"]').evaluateAll((els) =>
      els.slice(0, 8).map((el) => el.getAttribute("data-free")),
    );
    check("free filter keeps only free programmes", freeFlags.length > 0 && freeFlags.every((f) => f === "true"), freeFlags.join(","));
    await page.click('[data-testid="filter-free"]');

    // ---- weekend
    await page.click('[data-testid="filter-weekend"]');
    await page.waitForTimeout(400);
    const weekendCount = await page.locator('[data-testid="event-card"]').count();
    check("weekend filter returns programmes", weekendCount > 0, `cards=${weekendCount}`);
    await page.click('[data-testid="clear-filters"]');
    await page.waitForTimeout(300);

    // ---- region
    await page.selectOption('[data-testid="filter-region"]', "kln");
    await page.waitForTimeout(400);
    const regions = await page.locator('[data-testid="event-card"]').evaluateAll((els) =>
      els.slice(0, 6).map((el) => el.getAttribute("data-region")),
    );
    check("region filter keeps Kowloon", regions.every((r) => r === "kln"), regions.join(","));
    await page.selectOption('[data-testid="filter-region"]', "all");
    await page.waitForTimeout(200);

    // ---- calendar view
    await page.click('[data-view="calendar"]');
    await page.waitForSelector('[data-testid="weekend-columns"]');
    const weekendColumns = await page.locator('[data-testid="weekend-columns"] > section').count();
    check("weekend calendar shows Fri–Sun", weekendColumns === 3, `columns=${weekendColumns}`);
    const rows = await page.locator('[data-testid="calendar-event"]').count();
    check("calendar lists programmes", rows > 3, `rows=${rows}`);
    const chips = page.locator('[data-testid="day-rail"] button');
    await chips.nth(2).click();
    await page.waitForSelector('[data-testid="single-day"]');
    check("day rail opens a single day", await page.locator('[data-testid="single-day"]').isVisible());
    await page.screenshot({ path: path.join(SHOT_DIR, "eventpulse-hk-calendar.png") });
    await page.click('[data-testid="day-rail"] button >> nth=0');
    await page.waitForSelector('[data-testid="weekend-columns"]');

    // ---- map view
    await page.click('[data-view="map"]');
    await page.waitForSelector(".leaflet-container", { timeout: 30000 });
    await page.waitForTimeout(1800);
    const markers = await page.locator(".leaflet-marker-icon").count();
    check("map renders venue pins", markers > 5, `markers=${markers}`);
    await page.screenshot({ path: path.join(SHOT_DIR, "eventpulse-hk-map.png") });

    const cluster = page.locator(".ep-marker-host:has(.ep-cluster)").first();
    if (await cluster.count()) {
      const beforeZoom = await page.evaluate(() => document.querySelectorAll(".leaflet-marker-icon").length);
      await cluster.click({ force: true });
      await page.waitForTimeout(1400);
      const afterZoom = await page.evaluate(() => document.querySelectorAll(".leaflet-marker-icon").length);
      check("clustered pins expand on click", afterZoom >= beforeZoom, `${beforeZoom} → ${afterZoom}`);
    }

    const singlePin = page.locator(".ep-marker-host:has(.ep-pin)").first();
    await singlePin.click({ force: true });
    await page.waitForSelector('[data-testid="venue-events"]', { timeout: 10000 });
    const venueEvents = await page.locator('[data-testid="venue-events"] li').count();
    check("selecting a pin lists that venue's programmes", venueEvents > 0, `rows=${venueEvents}`);
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOT_DIR, "eventpulse-hk-map-selected.png") });

    // ---- detail drawer + favourites + ics
    await page.click('[data-view="cards"]');
    await page.waitForSelector('[data-testid="event-card"]');
    const firstTitle = await page.locator('[data-testid="event-card"] h3').first().innerText();
    await page.locator('[data-testid="event-card"]').first().click();
    await page.waitForSelector('[data-testid="event-detail"]');
    const detailTitle = await page.locator("#event-title").innerText();
    check("detail drawer opens with the same programme", detailTitle.trim() === firstTitle.trim(), detailTitle);
    check("detail lists dated occurrences", (await page.locator('[data-testid="detail-occurrences"] span').count()) > 0);
    await page.screenshot({ path: path.join(SHOT_DIR, "eventpulse-hk-detail.png") });

    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 15000 }),
      page.click('[data-testid="detail-ics"]'),
    ]);
    const icsPath = path.join(tmpdir(), "eventpulse-check.ics");
    await download.saveAs(icsPath);
    const ics = fs.readFileSync(icsPath, "utf8");
    check("calendar export downloads a .ics file", download.suggestedFilename().endsWith(".ics"), download.suggestedFilename());
    check("ics file is a valid calendar", ics.startsWith("BEGIN:VCALENDAR") && ics.includes("BEGIN:VEVENT") && ics.includes("END:VCALENDAR"));

    await page.click('[data-testid="detail-save"]');
    await page.waitForTimeout(300);
    const savedState = await page.getAttribute('[data-testid="detail-save"]', "aria-pressed");
    check("favourite toggles", savedState === "true", `aria-pressed=${savedState}`);
    await page.click('[data-testid="detail-close"]');
    await page.waitForTimeout(300);

    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector('[data-testid="event-card"]');
    await page.click('[data-testid="filter-saved"]');
    await page.waitForTimeout(400);
    const savedCards = await page.locator('[data-testid="event-card"]').count();
    check("favourites survive a reload", savedCards >= 1, `cards=${savedCards}`);
    await page.click('[data-testid="filter-saved"]');

    // ---- language toggle
    await page.click('[data-testid="lang-toggle"]');
    await page.waitForTimeout(500);
    const enTitle = await page.locator("h1").first().innerText();
    const htmlLang = await page.getAttribute("html", "lang");
    check("language toggle switches to English", enTitle.includes("EventPulse") && htmlLang === "en", `${enTitle} / ${htmlLang}`);
    await page.screenshot({ path: path.join(SHOT_DIR, "eventpulse-hk-en.png") });
    await page.click('[data-testid="lang-toggle"]');
    await page.waitForTimeout(300);

    // ---- refresh
    await page.click('[data-testid="refresh-button"]');
    await page.waitForTimeout(2500);
    const toast = await page.locator('[data-testid="toast"]').innerText();
    check("refresh button reports a reload", /已擷取|Latest|失敗|failed/i.test(toast), toast.trim());
    const refreshedSource = await page.getAttribute('[data-testid="source-status"]', "data-source");
    check("refresh keeps a declared source", refreshedSource === "live" || refreshedSource === "fallback", refreshedSource);

    // ---- deep link
    await page.goto(`${BASE}?genre=exhibition&free=1`, { waitUntil: "networkidle" });
    await page.waitForSelector('[data-testid="event-card"]');
    const activeGenre = await page.getAttribute('[data-testid="genre-exhibition"]', "data-active");
    const deepFlags = await page.locator('[data-testid="event-card"]').evaluateAll((els) =>
      els.slice(0, 5).map((el) => [el.getAttribute("data-genre"), el.getAttribute("data-free")]),
    );
    check("deep link restores filters", activeGenre === "true" && deepFlags.every(([g, f]) => g === "exhibition" && f === "true"));
  }

  if (vp.label === "mobile") {
    const drawerWidth = await page.evaluate(() => window.innerWidth);
    await page.locator('[data-testid="event-card"]').first().click();
    await page.waitForSelector('[data-testid="event-detail"]');
    await page.waitForTimeout(700);
    const box = await page.locator('[data-testid="event-detail"]').boundingBox();
    check("mobile detail is a full-width sheet", box && Math.abs(box.width - drawerWidth) <= 2, `width=${box?.width}`);
    check("mobile detail does not overflow", (await overflow(page)) <= 1);
    await page.screenshot({ path: path.join(SHOT_DIR, "eventpulse-hk-mobile-detail.png") });
    await page.click('[data-testid="detail-close"]');
    await page.click('[data-view="calendar"]');
    await page.waitForSelector('[data-testid="weekend-columns"]');
    const stacked = await page.evaluate(() => {
      const cols = Array.from(document.querySelectorAll('[data-testid="weekend-columns"] > section'));
      return new Set(cols.slice(0, 3).map((c) => Math.round(c.getBoundingClientRect().left))).size;
    });
    check("mobile calendar stacks the weekend", stacked === 1, `columns=${stacked}`);
    await page.click('[data-view="map"]');
    await page.waitForSelector(".leaflet-container", { timeout: 30000 });
    await page.waitForTimeout(1500);
    check("mobile map renders", (await page.locator(".leaflet-marker-icon").count()) > 3);
  }

  await ctx.close();
}

await browser.close();
if (server) server.kill();

const failures = results.filter((r) => !r.ok);
console.log(`\n${results.length - failures.length}/${results.length} checks passed`);
if (failures.length) {
  console.log("failed:");
  for (const f of failures) console.log(`  ✗ ${f.name} ${f.detail}`);
  process.exit(1);
}
