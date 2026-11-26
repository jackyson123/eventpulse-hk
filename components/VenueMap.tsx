"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { VenueGroup } from "@/lib/venues";
import type { Lang } from "@/lib/types";

interface Cluster {
  key: string;
  lat: number;
  lng: number;
  groups: VenueGroup[];
  total: number;
}

const HK_BOUNDS: L.LatLngBoundsExpression = [
  [22.13, 113.8],
  [22.58, 114.46],
];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Grid clustering so dense districts read as one number instead of a pile of pins. */
export function clusterVenues(groups: VenueGroup[], zoom: number): Cluster[] {
  const step = zoom <= 10 ? 0.06 : zoom === 11 ? 0.03 : zoom === 12 ? 0.016 : zoom === 13 ? 0.008 : zoom === 14 ? 0.004 : 0.002;
  const buckets = new Map<string, Cluster>();
  for (const group of groups) {
    const grid = `${Math.floor(group.lat / step)}:${Math.floor(group.lng / step)}`;
    const existing = buckets.get(grid);
    if (existing) {
      existing.groups.push(group);
      existing.total += group.events.length;
      existing.lat = (existing.lat * (existing.groups.length - 1) + group.lat) / existing.groups.length;
      existing.lng = (existing.lng * (existing.groups.length - 1) + group.lng) / existing.groups.length;
    } else {
      buckets.set(grid, {
        key: grid,
        lat: group.lat,
        lng: group.lng,
        groups: [group],
        total: group.events.length,
      });
    }
  }
  return Array.from(buckets.values());
}

export default function VenueMap({
  groups,
  selected,
  lang,
  onSelect,
}: {
  groups: VenueGroup[];
  selected: string | null;
  lang: Lang;
  onSelect: (key: string) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const groupsRef = useRef(groups);
  const selectedRef = useRef(selected);
  const langRef = useRef(lang);
  const onSelectRef = useRef(onSelect);
  const drawRef = useRef<() => void>(() => {});
  const hasFit = useRef(false);

  groupsRef.current = groups;
  selectedRef.current = selected;
  langRef.current = lang;
  onSelectRef.current = onSelect;

  useEffect(() => {
    if (!host.current || mapRef.current) return;
    const map = L.map(host.current, {
      zoomControl: true,
      scrollWheelZoom: false,
      minZoom: 10,
      maxBounds: [
        [22.0, 113.6],
        [22.75, 114.65],
      ],
    }).setView([22.34, 114.16], 11);

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
    }).addTo(map);

    L.control.scale({ imperial: false, position: "bottomleft" }).addTo(map);
    map.fitBounds(HK_BOUNDS, { padding: [14, 14] });
    map.on("zoomend", () => drawRef.current());
    map.on("click", () => onSelectRef.current(""));
    mapRef.current = map;

    const observer = new ResizeObserver(() => {
      map.invalidateSize();
      if (!hasFit.current && groupsRef.current.length) {
        const bounds = L.latLngBounds(groupsRef.current.map((g) => [g.lat, g.lng] as [number, number]));
        map.fitBounds(bounds.pad(0.08), { maxZoom: 12, animate: false });
        hasFit.current = true;
      }
    });
    observer.observe(host.current);

    drawRef.current();
    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    drawRef.current = () => {
      const map = mapRef.current;
      if (!map) return;
      const zoom = map.getZoom();
      const useLang = langRef.current;
      const currentSelected = selectedRef.current;
      const source = groupsRef.current;

      layerRef.current?.remove();
      if (!hasFit.current && source.length) {
        map.invalidateSize();
        const bounds = L.latLngBounds(source.map((g) => [g.lat, g.lng] as [number, number]));
        map.fitBounds(bounds.pad(0.08), { maxZoom: 12, animate: false });
        hasFit.current = true;
      }
      const layer = L.layerGroup().addTo(map);
      layerRef.current = layer;

      for (const cluster of clusterVenues(source, zoom)) {
        const single = cluster.groups.length === 1 ? cluster.groups[0] : null;
        const isSelected = single ? single.key === currentSelected : false;
        const allFree = cluster.groups.every((g) => g.freeCount === g.events.length);
        const label = single
          ? `${cluster.total}`
          : `${cluster.total}`;
        const icon = L.divIcon({
          className: "ep-marker-host",
          html: single
            ? `<div class="ep-pin${allFree ? " ep-pin--free" : ""}" data-selected="${isSelected}">${label}</div>`
            : `<div class="ep-cluster" data-selected="false">${label}</div>`,
          iconSize: single ? [34, 34] : [40, 40],
          iconAnchor: single ? [17, 17] : [20, 20],
        });

        const tooltip = single
          ? `<strong>${escapeHtml(useLang === "zh" ? single.nameC : single.nameE)}</strong><br/>${single.events.length} ${
              useLang === "zh" ? "個節目" : "programmes"
            }`
          : `<strong>${cluster.groups.length} ${useLang === "zh" ? "個場地" : "venues"}</strong><br/>${cluster.total} ${
              useLang === "zh" ? "個節目" : "programmes"
            }`;

        const marker = L.marker([cluster.lat, cluster.lng], {
          icon,
          title: single ? (useLang === "zh" ? single.nameC : single.nameE) : `${cluster.total}`,
          alt: single ? (useLang === "zh" ? single.nameC : single.nameE) : `${cluster.total}`,
          riseOnHover: true,
        });
        marker.bindTooltip(tooltip, { className: "ep-tooltip", direction: "top", offset: [0, -14] });
        marker.on("click", () => {
          if (single) {
            onSelectRef.current(single.key);
            map.panInside([single.lat, single.lng], { padding: [40, 40] });
          } else {
            const bounds = L.latLngBounds(cluster.groups.map((g) => [g.lat, g.lng] as [number, number]));
            map.fitBounds(bounds.pad(0.25), { maxZoom: Math.min(zoom + 2, 16) });
          }
        });
        marker.addTo(layer);
      }
    };
    drawRef.current();
  }, [groups, lang, selected]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selected) return;
    const group = groupsRef.current.find((g) => g.key === selected);
    if (!group) return;
    map.setView([group.lat, group.lng], Math.max(map.getZoom(), 14), { animate: true });
  }, [selected]);

  return <div ref={host} className="h-full w-full" data-testid="venue-map" aria-label="Venue map" />;
}
