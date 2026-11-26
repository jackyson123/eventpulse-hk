"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import FilterBar from "@/components/FilterBar";
import EventWall from "@/components/EventWall";
import WeekendCalendar from "@/components/WeekendCalendar";
import MapView from "@/components/MapView";
import EventDetail from "@/components/EventDetail";
import Footer from "@/components/Footer";
import { EMPTY_FILTERS, filterEvents, genreCounts, sortByDate } from "@/lib/filters";
import { downloadEventIcs } from "@/lib/download";
import { T } from "@/lib/i18n";
import { useFavourites } from "@/lib/useFavourites";
import type { Dataset, EventItem, FilterState, Lang, ViewId } from "@/lib/types";

const PAGE = 24;

export default function EventPulseApp({
  initialDataset,
  initial,
}: {
  initialDataset: Dataset;
  initial: { lang: Lang; view: ViewId; filters: FilterState; eventId: string | null; day: string | null };
}) {
  const [dataset, setDataset] = useState<Dataset>(initialDataset);
  const [lang, setLang] = useState<Lang>(initial.lang);
  const [view, setView] = useState<ViewId>(initial.view);
  const [filters, setFilters] = useState<FilterState>(initial.filters);
  const [day, setDay] = useState<string | null>(initial.day);
  const [selectedId, setSelectedId] = useState<string | null>(initial.eventId);
  const [visible, setVisible] = useState(PAGE);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const favourites = useFavourites();

  const { events, meta, today } = dataset;
  const freeCount = useMemo(() => events.filter((e) => e.isFree).length, [events]);

  const filtered = useMemo(
    () => sortByDate(filterEvents(events, filters, today, favourites.set)),
    [events, filters, today, favourites.set],
  );

  const counts = useMemo(
    () => genreCounts(events, filters, today, favourites.set),
    [events, filters, today, favourites.set],
  );

  const selected: EventItem | null = useMemo(
    () => events.find((e) => e.id === selectedId) ?? null,
    [events, selectedId],
  );

  useEffect(() => {
    setVisible(PAGE);
  }, [filters, view]);

  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-Hant-HK" : "en";
  }, [lang]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (view !== "cards") params.set("view", view);
    if (lang !== "zh") params.set("lang", lang);
    if (filters.q) params.set("q", filters.q);
    if (filters.genre !== "all") params.set("genre", filters.genre);
    if (filters.region !== "all") params.set("region", filters.region);
    if (filters.district !== "all") params.set("district", filters.district);
    if (filters.weekend) params.set("weekend", "1");
    if (filters.free) params.set("free", "1");
    if (filters.favourites) params.set("saved", "1");
    if (day) params.set("day", day);
    if (selectedId) params.set("event", selectedId);
    const query = params.toString();
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  }, [view, lang, filters, day, selectedId]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const patch = useCallback((next: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...next }));
  }, []);

  const clear = useCallback(() => setFilters({ ...EMPTY_FILTERS }), []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/events?refresh=1", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const next = (await res.json()) as Dataset;
      setDataset(next);
      setToast(lang === "zh" ? "已擷取康文署最新資料" : "Latest LCSD data loaded");
    } catch {
      setToast(lang === "zh" ? "更新失敗，稍後再試" : "Refresh failed, try again later");
    } finally {
      setRefreshing(false);
    }
  }, [lang]);

  const handleIcs = useCallback(
    (event: EventItem) => {
      downloadEventIcs(event, lang);
      setToast(lang === "zh" ? "已下載 .ics 日曆檔" : ".ics calendar file downloaded");
    },
    [lang],
  );

  return (
    <div className="relative z-10">
      <a
        href="#programmes"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-[12px] focus:text-paper"
      >
        {lang === "zh" ? "跳到節目" : "Skip to programmes"}
      </a>

      <Header
        lang={lang}
        view={view}
        meta={meta}
        onLang={setLang}
        onView={(next) => {
          setView(next);
          setSelectedId(null);
        }}
        onRefresh={refresh}
        refreshing={refreshing}
      />

      <main id="programmes">
        <Hero lang={lang} meta={meta} today={today} freeCount={freeCount} />

        <FilterBar
          lang={lang}
          filters={filters}
          onChange={patch}
          onClear={clear}
          counts={counts}
          savedCount={favourites.count}
          resultCount={filtered.length}
        />

        {view === "cards" && (
          <EventWall
            events={filtered.slice(0, visible)}
            total={filtered.length}
            lang={lang}
            saved={favourites.set}
            onToggleSave={favourites.toggle}
            onOpen={(id) => setSelectedId(id)}
            onIcs={handleIcs}
            onMore={() => setVisible((v) => v + PAGE)}
            onClear={clear}
          />
        )}

        {view === "calendar" && (
          <WeekendCalendar
            events={filtered}
            lang={lang}
            today={today}
            day={day}
            onDay={setDay}
            onOpen={(id) => setSelectedId(id)}
            saved={favourites.set}
            onToggleSave={favourites.toggle}
          />
        )}

        {view === "map" && <MapView events={filtered} lang={lang} today={today} onOpen={setSelectedId} />}
      </main>

      <Footer lang={lang} meta={meta} />

      {selected && (
        <EventDetail
          event={selected}
          lang={lang}
          saved={favourites.set.has(selected.id)}
          onClose={() => setSelectedId(null)}
          onToggleSave={() => favourites.toggle(selected.id)}
          onIcs={() => handleIcs(selected)}
          today={today}
        />
      )}

      <div
        aria-live="polite"
        data-testid="toast"
        className={`pointer-events-none fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-[11.5px] text-paper shadow-lift transition-all duration-300 ${
          toast ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
        }`}
      >
        {toast ?? T.refreshed[lang]}
      </div>
    </div>
  );
}
