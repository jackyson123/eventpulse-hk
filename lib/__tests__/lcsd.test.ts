import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { categoryLabel, genreFor } from "../categories";
import { parseEventsXml, parseVenuesXml } from "../lcsd";
import type { EventItem } from "../types";

const EVENTS_XML = `<?xml version="1.0" encoding="UTF-8"?>
<events>
  <event id="1">
    <titlec><![CDATA[《樂‧韻》學生演唱會2026]]></titlec>
    <titlee><![CDATA[Student Concert 2026]]></titlee>
    <cat1><![CDATA[inc4]]></cat1>
    <cat2><![CDATA[inc4sc1]]></cat2>
    <predateC><![CDATA[19/12/2026 (六) 19:30
20/12/2026 (日) 15:00]]></predateC>
    <predateE><![CDATA[19/12/2026 (Sat) 19:30]]></predateE>
    <venueid><![CDATA[50110014]]></venueid>
    <pricec><![CDATA[$300]]></pricec>
    <pricee><![CDATA[$300]]></pricee>
    <descc><![CDATA[一場學生音樂會。]]></descc>
    <urlc><![CDATA[https://example.com/concert]]></urlc>
    <enquiry><![CDATA[9223 9580]]></enquiry>
    <presenterorgc><![CDATA[新青年協會主辦]]></presenterorgc>
  </event>
  <event id="2">
    <titlec><![CDATA[兒童故事時間]]></titlec>
    <titlee><![CDATA[Children's Story Time]]></titlee>
    <cat1><![CDATA[inc7]]></cat1>
    <cat2><![CDATA[inc7sc1]]></cat2>
    <predateC><![CDATA[5/12/2026 (六) 11:00]]></predateC>
    <venueid><![CDATA[100]]></venueid>
    <pricec><![CDATA[免費節目]]></pricec>
    <pricee><![CDATA[Free Activities]]></pricee>
  </event>
  <event id="3">
    <titlec><![CDATA[未知場地節目]]></titlec>
    <titlee><![CDATA[Unknown venue programme]]></titlee>
    <cat1><![CDATA[inc4]]></cat1>
    <cat2><![CDATA[inc4sc14]]></cat2>
    <predateC><![CDATA[待定]]></predateC>
    <venueid><![CDATA[999999]]></venueid>
    <pricec />
  </event>
</events>`;

const VENUES_XML = `<?xml version="1.0" encoding="UTF-8"?>
<venues>
  <venue id="50110014">
    <venuec><![CDATA[香港文化中心 (音樂廳)]]></venuec>
    <venuee><![CDATA[Hong Kong Cultural Centre (Concert Hall)]]></venuee>
    <latitude><![CDATA[22.29386]]></latitude>
    <longitude><![CDATA[114.17053]]></longitude>
  </venue>
  <venue id="100">
    <venuec><![CDATA[大埔公共圖書館]]></venuec>
    <venuee><![CDATA[Tai Po Public Library]]></venuee>
    <latitude />
    <longitude />
  </venue>
</venues>`;

describe("parseVenuesXml", () => {
  const venues = parseVenuesXml(VENUES_XML);

  it("keeps LCSD coordinates and joins district metadata", () => {
    const cc = venues.find((v) => v.id === "50110014")!;
    expect(cc.nameC).toBe("香港文化中心 (音樂廳)");
    expect(cc.lat).toBeCloseTo(22.29386, 4);
    expect(cc.district).toBe("油尖旺區");
    expect(cc.region).toBe("kln");
  });

  it("falls back to the OSM coordinate set when LCSD has none", () => {
    const lib = venues.find((v) => v.id === "100")!;
    expect(lib.lat).toBeGreaterThan(22.4);
    expect(lib.lat).toBeLessThan(22.5);
    expect(lib.district).toBe("大埔區");
  });
});

describe("parseEventsXml", () => {
  const venues = parseVenuesXml(VENUES_XML);
  const events = parseEventsXml(EVENTS_XML, venues, "2026-11-26");

  it("maps LCSD categories onto genres", () => {
    expect(events[0].genre).toBe("music");
    expect(events[0].dateTextC).toContain("19/12/2026");
    expect(categoryLabel("inc4sc1", "inc4", "zh")).toBe("音樂");
    expect(genreFor("inc7sc1", "inc7")).toBe("family");
    expect(genreFor("mystery", "inc9")).toBe("variety");
  });

  it("parses occurrences, times and next date", () => {
    const first = events[0];
    expect(first.occurrences).toEqual([
      { date: "2026-12-19", times: ["19:30"] },
      { date: "2026-12-20", times: ["15:00"] },
    ]);
    expect(first.nextDate).toBe("2026-12-19");
    expect(first.lastDate).toBe("2026-12-20");
  });

  it("joins venue names, district and coordinates", () => {
    expect(events[0].venueNameC).toBe("香港文化中心 (音樂廳)");
    expect(events[0].district).toBe("油尖旺區");
    expect(events[0].lat).toBeCloseTo(22.29386, 4);
  });

  it("detects free programmes from the price fields", () => {
    expect(events[0].isFree).toBe(false);
    expect(events[1].isFree).toBe(true);
    expect(events[2].isFree).toBe(false);
  });

  it("survives unknown venues and unparsable dates", () => {
    const odd = events[2];
    expect(odd.venueNameC).toBe("");
    expect(odd.district).toBeNull();
    expect(odd.nextDate).toBeNull();
  });
});

describe("bundled LCSD snapshot", () => {
  const eventsXml = fs.readFileSync(path.join(process.cwd(), "data/events.xml"), "utf8");
  const venuesXml = fs.readFileSync(path.join(process.cwd(), "data/venues.xml"), "utf8");
  const venues = parseVenuesXml(venuesXml);
  const events: EventItem[] = parseEventsXml(eventsXml, venues, "2026-11-26");

  it("holds the real programme feed", () => {
    expect(events.length).toBeGreaterThan(800);
    expect(venues.length).toBeGreaterThan(100);
  });

  it("parses a schedule for almost every programme", () => {
    const withDates = events.filter((e) => e.occurrences.length > 0).length;
    const ratio = withDates / events.length;
    console.log(`snapshot: ${withDates}/${events.length} events with parsed dates (${(ratio * 100).toFixed(1)}%)`);
    expect(ratio).toBeGreaterThan(0.85);
  });

  it("places nearly every event on the map", () => {
    const withCoords = events.filter((e) => e.lat && e.lng).length;
    console.log(`snapshot: ${withCoords}/${events.length} events with coordinates`);
    expect(withCoords / events.length).toBeGreaterThan(0.95);
  });

  it("covers all three regions and the free programme flag", () => {
    const regions = new Set(events.map((e) => e.region).filter(Boolean));
    expect(regions).toEqual(new Set(["hk", "kln", "nt"]));
    expect(events.filter((e) => e.isFree).length).toBeGreaterThan(100);
  });

  it("leaves no event with an unknown genre bucket", () => {
    expect(events.every((e) => !!e.genre)).toBe(true);
    expect(events.filter((e) => e.genre === "other").length / events.length).toBeLessThan(0.02);
  });
});
