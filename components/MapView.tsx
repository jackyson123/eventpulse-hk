"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { ArrowUpRightIcon } from "@/components/Icons";
import { GenreBadge } from "@/components/Badges";
import { formatDate, timesLabel } from "@/lib/dates";
import { districtLabel } from "@/lib/categories";
import { primaryTitle, venueLabel } from "@/lib/display";
import { T } from "@/lib/i18n";
import { groupEventsByVenue } from "@/lib/venues";
import type { EventItem, Lang } from "@/lib/types";

const VenueMap = dynamic(() => import("./VenueMap"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full w-full place-items-center bg-paper2 text-[11px] text-faint">
      {T.loadingMap.zh}
    </div>
  ),
});

export default function MapView({
  events,
  lang,
  today,
  onOpen,
}: {
  events: EventItem[];
  lang: Lang;
  today: string;
  onOpen: (id: string) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const groups = useMemo(() => groupEventsByVenue(events), [events]);
  const group = groups.find((g) => g.key === selected) ?? null;

  const mapsHref = group
    ? `https://www.google.com/maps/search/?api=1&query=${group.lat},${group.lng}`
    : "";

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-14 pt-3 sm:px-6 lg:px-10">
      <div className="grid gap-3.5 lg:grid-cols-[1.55fr_1fr]">
        <div className="relative h-[46vh] min-h-[300px] overflow-hidden rounded-xl border border-line bg-paper2 sm:h-[430px] lg:h-[600px]">
          <VenueMap groups={groups} selected={selected} lang={lang} onSelect={setSelected} />
          <div className="pointer-events-none absolute bottom-3 left-3 z-[500] rounded-full bg-white/90 px-2.5 py-1 text-[9.5px] text-muted shadow-sm ring-1 ring-line">
            {T.mapLegend[lang]}
          </div>
        </div>

        <aside className="flex min-h-[240px] flex-col overflow-hidden rounded-xl border border-line bg-white">
          {group ? (
            <>
              <header className="border-b border-line px-4 py-3.5">
                <p className="text-[9.5px] uppercase tracking-[0.22em] text-faint">{T.venueEvents[lang]}</p>
                <h2 className="mt-1.5 break-words font-serif text-[20px] leading-tight">
                  {lang === "zh" ? group.nameC : group.nameE}
                </h2>
                <p className="mt-1 text-[11px] text-muted">
                  {[districtLabel(group.district, lang), group.address].filter(Boolean).join(" · ")}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[10px] text-muted">
                  <span className="rounded-full bg-paper2 px-2 py-0.5 tabular-nums">
                    {group.events.length} {T.results[lang]}
                  </span>
                  {group.freeCount > 0 && (
                    <span className="rounded-full bg-emerald-pale px-2 py-0.5 text-emerald-deep tabular-nums">
                      {group.freeCount} {T.freeBadge[lang]}
                    </span>
                  )}
                  <a
                    href={mapsHref}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 underline decoration-line underline-offset-2 hover:text-ink"
                  >
                    {T.openInMaps[lang]}
                    <ArrowUpRightIcon className="h-3 w-3" />
                  </a>
                </div>
              </header>
              <ul className="max-h-[420px] flex-1 divide-y divide-line/60 overflow-y-auto" data-testid="venue-events">
                {group.events.slice(0, 40).map((e) => (
                  <li key={e.id}>
                    <button
                      type="button"
                      onClick={() => onOpen(e.id)}
                      className="group flex w-full items-start gap-2.5 px-4 py-2.5 text-left transition hover:bg-paper/70"
                    >
                      <span className="mt-0.5 w-14 shrink-0 text-[10px] tabular-nums text-muted">
                        {e.nextDate ? formatDate(e.nextDate, lang) : T.dateTbc[lang]}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block break-words font-serif text-[13px] leading-snug group-hover:underline decoration-line underline-offset-4">
                          {primaryTitle(e, lang)}
                        </span>
                        <span className="mt-0.5 block text-[10px] text-faint">
                          {venueLabel(e, lang)}
                          {e.occurrences[0]?.times.length
                            ? ` · ${timesLabel(e.occurrences[0].times, lang)}`
                            : ""}
                        </span>
                      </span>
                      <GenreBadge genre={e.genre} lang={lang} compact />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <header className="border-b border-line px-4 py-3.5">
                <p className="text-[9.5px] uppercase tracking-[0.22em] text-faint">{T.venueGroupNote[lang]}</p>
                <h2 className="mt-1.5 font-serif text-[20px] leading-tight">{T.mapHint[lang]}</h2>
                <p className="mt-1 text-[11px] text-muted tabular-nums">
                  {groups.length} {lang === "zh" ? "個場地" : "venues"} · {events.length} {T.results[lang]}
                </p>
              </header>
              <div className="flex-1 overflow-y-auto p-3">
                <p className="px-1 pb-2 text-[9.5px] uppercase tracking-[0.22em] text-faint">{T.venuesTop[lang]}</p>
                <ul className="space-y-1">
                  {groups.slice(0, 8).map((g) => (
                    <li key={g.key}>
                      <button
                        type="button"
                        onClick={() => setSelected(g.key)}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition hover:bg-paper"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-[12px] font-medium">
                            {lang === "zh" ? g.nameC : g.nameE}
                          </span>
                          <span className="block truncate text-[10px] text-faint">{districtLabel(g.district, lang)}</span>
                        </span>
                        <span className="shrink-0 rounded-full bg-paper2 px-2 py-0.5 text-[10px] tabular-nums text-muted">
                          {g.events.length}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              <footer className="border-t border-line px-4 py-2 text-[9.5px] text-faint">
                {today ? `${T.statUpdated[lang]} · ${formatDate(today, lang, "long")}` : ""}
              </footer>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
