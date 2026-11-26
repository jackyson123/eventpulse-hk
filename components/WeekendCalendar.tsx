"use client";

import { useMemo, useState } from "react";
import { BookmarkIcon } from "@/components/Icons";
import { FreeBadge, GenreBadge } from "@/components/Badges";
import { addDays, formatDate, nextDays, timesLabel, weekdayName, weekendWindow } from "@/lib/dates";
import { districtLabel } from "@/lib/categories";
import { primaryTitle, venueLabel } from "@/lib/display";
import { T } from "@/lib/i18n";
import type { EventItem, Lang } from "@/lib/types";

interface DayBucket {
  timed: EventItem[];
  ongoing: EventItem[];
}

function timeOf(event: EventItem, iso: string): string {
  return event.occurrences.find((o) => o.date === iso)?.times[0] ?? "99:99";
}

function bucketFor(events: EventItem[], iso: string): DayBucket {
  const timed: EventItem[] = [];
  const ongoing: EventItem[] = [];
  for (const event of events) {
    if (event.occurrences.some((o) => o.date === iso)) timed.push(event);
    else if (event.recurring && event.spanStart && event.spanEnd && event.spanStart <= iso && iso <= event.spanEnd) {
      ongoing.push(event);
    }
  }
  timed.sort((a, b) => timeOf(a, iso).localeCompare(timeOf(b, iso)) || a.titleC.localeCompare(b.titleC));
  ongoing.sort((a, b) => a.titleC.localeCompare(b.titleC));
  return { timed, ongoing };
}

function DayRow({
  event,
  iso,
  lang,
  onOpen,
  saved,
  onToggleSave,
  ongoing,
}: {
  event: EventItem;
  iso: string;
  lang: Lang;
  onOpen: () => void;
  saved: boolean;
  onToggleSave: () => void;
  ongoing?: boolean;
}) {
  const times = ongoing ? [] : (event.occurrences.find((o) => o.date === iso)?.times ?? []);
  return (
    <li className="group flex items-start gap-2.5 px-3 py-2 hover:bg-paper/70 sm:px-4">
      <button
        type="button"
        onClick={onOpen}
        className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
        data-testid="calendar-event"
      >
        <span className="mt-0.5 w-[52px] shrink-0 whitespace-nowrap text-[10.5px] font-medium tabular-nums text-muted">
          {times.length ? timesLabel(times, lang) : ongoing ? (lang === "zh" ? "展出中" : "Ongoing") : "—"}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block break-words font-serif text-[13.5px] leading-snug text-ink group-hover:underline decoration-line underline-offset-4">
            {primaryTitle(event, lang)}
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[10px] text-faint">
            <span className="truncate">{venueLabel(event, lang)}</span>
            {event.district && <span>· {districtLabel(event.district, lang)}</span>}
            {event.isFree && <span className="text-emerald-deep">· {T.freeBadge[lang]}</span>}
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleSave();
        }}
        aria-label={saved ? T.saved[lang] : T.save[lang]}
        aria-pressed={saved}
        className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full transition ${
          saved ? "text-emerald-deep" : "text-faint/50 hover:text-ink"
        }`}
      >
        <BookmarkIcon filled={saved} className="h-3 w-3" />
      </button>
    </li>
  );
}

function OngoingSection({
  bucket,
  iso,
  lang,
  onOpen,
  onDay,
  saved,
  onToggleSave,
  limit,
}: {
  bucket: EventItem[];
  iso: string;
  lang: Lang;
  onOpen: (id: string) => void;
  onDay: (day: string) => void;
  saved: Set<string>;
  onToggleSave: (id: string) => void;
  limit: number;
}) {
  const [open, setOpen] = useState(false);
  if (!bucket.length) return null;
  const shown = open ? bucket : bucket.slice(0, limit);
  return (
    <div className="border-t border-line/70 bg-paper/40" data-testid="ongoing-section">
      <p className="flex items-center justify-between px-3 pb-1 pt-2 text-[9px] uppercase tracking-[0.18em] text-faint sm:px-4">
        <span>{lang === "zh" ? "展出中 · 長期節目" : "Ongoing · long runs"}</span>
        <span className="tabular-nums">{bucket.length}</span>
      </p>
      <ul className="divide-y divide-line/50">
        {shown.map((e) => (
          <DayRow
            key={e.id}
            event={e}
            iso={iso}
            lang={lang}
            ongoing
            onOpen={() => onOpen(e.id)}
            saved={saved.has(e.id)}
            onToggleSave={() => onToggleSave(e.id)}
          />
        ))}
      </ul>
      {bucket.length > limit && !open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="w-full border-t border-line/50 px-3 py-1.5 text-left text-[10px] text-muted hover:text-ink"
        >
          + {bucket.length - limit} {lang === "zh" ? "個展出中節目" : "more ongoing"}
        </button>
      )}
      {open && (
        <button
          type="button"
          onClick={() => (limit > 6 ? onDay(iso) : setOpen(false))}
          className="w-full border-t border-line/50 px-3 py-1.5 text-left text-[10px] text-muted hover:text-ink"
        >
          {lang === "zh" ? "收起" : "Collapse"}
        </button>
      )}
    </div>
  );
}

export default function WeekendCalendar({
  events,
  lang,
  today,
  day,
  onDay,
  onOpen,
  saved,
  onToggleSave,
}: {
  events: EventItem[];
  lang: Lang;
  today: string;
  day: string | null;
  onDay: (day: string | null) => void;
  onOpen: (id: string) => void;
  saved: Set<string>;
  onToggleSave: (id: string) => void;
}) {
  const weekend = weekendWindow(today);
  const days = useMemo(() => nextDays(today, 14), [today]);
  const buckets = useMemo(() => {
    const map = new Map<string, DayBucket>();
    for (const d of days) map.set(d, bucketFor(events, d));
    map.set(weekend.friday, bucketFor(events, weekend.friday));
    map.set(weekend.saturday, bucketFor(events, weekend.saturday));
    map.set(weekend.sunday, bucketFor(events, weekend.sunday));
    return map;
  }, [events, days, weekend.friday, weekend.saturday, weekend.sunday]);

  const bucket = (d: string): DayBucket => buckets.get(d) ?? { timed: [], ongoing: [] };
  const weekendDays = [weekend.friday, weekend.saturday, weekend.sunday];
  const weekendTimed = weekendDays.reduce((n, d) => n + bucket(d).timed.length, 0);
  const afterWeekend = days.filter((d) => d > weekend.end && bucket(d).timed.length + bucket(d).ongoing.length > 0);
  const selected = day ? bucket(day) : null;

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-14 pt-3 sm:px-6 lg:px-10">
      <div className="relative">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pr-8 no-scrollbar" data-testid="day-rail">
          <button
            type="button"
            onClick={() => onDay(null)}
            data-active={!day}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
              !day ? "border-ink bg-ink text-paper" : "border-line bg-white text-muted hover:text-ink"
            }`}
          >
            {T.weekendHeading[lang]}
            <span className="tabular-nums opacity-60">{weekendTimed}</span>
          </button>
          {days.map((d) => {
            const n = bucket(d).timed.length;
            const on = day === d;
            return (
              <button
                key={d}
                type="button"
                onClick={() => onDay(on ? null : d)}
                data-active={on}
                data-day={d}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] transition ${
                  on ? "border-ink bg-ink text-paper" : "border-line bg-white text-muted hover:text-ink"
                }`}
              >
                <span className="tabular-nums font-medium">
                  {d === today ? T.today[lang] : formatDate(d, lang)}
                </span>
                <span className={`tabular-nums text-[10px] ${on ? "opacity-70" : "text-faint"}`}>{n}</span>
              </button>
            );
          })}
        </div>
        <div className="pointer-events-none absolute right-0 top-0 h-full w-10 bg-gradient-to-l from-paper to-transparent" />
      </div>

      {day && selected ? (
        <section className="mt-3 overflow-hidden rounded-xl border border-line bg-white" data-testid="single-day">
          <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line px-4 py-3">
            <h2 className="font-serif text-[19px] tracking-tight sm:text-[21px]">{formatDate(day, lang, "long")}</h2>
            <p className="text-[11px] text-muted tabular-nums">
              {selected.timed.length} {lang === "zh" ? "個節目" : "programmes"}
              {selected.ongoing.length > 0 &&
                ` · ${selected.ongoing.length} ${lang === "zh" ? "個展出中" : "ongoing"}`}
            </p>
          </header>
          {selected.timed.length ? (
            <ul className="divide-y divide-line/60">
              {selected.timed.map((e) => (
                <DayRow
                  key={e.id}
                  event={e}
                  iso={day}
                  lang={lang}
                  onOpen={() => onOpen(e.id)}
                  saved={saved.has(e.id)}
                  onToggleSave={() => onToggleSave(e.id)}
                />
              ))}
            </ul>
          ) : (
            <p className="px-4 py-8 text-center text-[11.5px] text-faint">{T.noResults[lang]}</p>
          )}
          <OngoingSection
            bucket={selected.ongoing}
            iso={day}
            lang={lang}
            onOpen={onOpen}
            onDay={() => {}}
            saved={saved}
            onToggleSave={onToggleSave}
            limit={999}
          />
        </section>
      ) : (
        <>
          <div className="mt-4 flex items-baseline justify-between gap-3">
            <h2 className="font-serif text-[22px] tracking-tight sm:text-[26px]">{T.weekendHeading[lang]}</h2>
            <p className="text-[10.5px] text-muted">
              {formatDate(weekend.friday, lang)} — {formatDate(weekend.sunday, lang)}
            </p>
          </div>

          <div className="mt-3 grid gap-3.5 md:grid-cols-3" data-testid="weekend-columns">
            {weekendDays.map((d) => {
              const b = bucket(d);
              return (
                <section key={d} className="flex flex-col overflow-hidden rounded-xl border border-line bg-white">
                  <header className="flex items-end justify-between gap-2 border-b border-line px-4 py-3">
                    <div>
                      <p className="text-[9.5px] uppercase tracking-[0.22em] text-faint">{weekdayName(d, lang)}</p>
                      <p className="mt-1 font-serif text-[26px] leading-none tabular-nums">
                        {Number(d.slice(8))}
                        <span className="ml-1.5 font-sans text-[11px] text-muted">
                          {lang === "zh" ? `${Number(d.slice(5, 7))}月` : formatDate(d, "en").split(" ")[1]}
                        </span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[12px] font-medium tabular-nums">{b.timed.length}</p>
                      <p className="text-[9px] uppercase tracking-[0.12em] text-faint">
                        {lang === "zh" ? "個節目" : "shows"}
                      </p>
                    </div>
                  </header>

                  {b.timed.length ? (
                    <ul className="divide-y divide-line/60">
                      {b.timed.slice(0, 6).map((e) => (
                        <DayRow
                          key={e.id}
                          event={e}
                          iso={d}
                          lang={lang}
                          onOpen={() => onOpen(e.id)}
                          saved={saved.has(e.id)}
                          onToggleSave={() => onToggleSave(e.id)}
                        />
                      ))}
                    </ul>
                  ) : (
                    <p className="px-4 py-6 text-center text-[11px] text-faint">—</p>
                  )}

                  {b.timed.length > 6 && (
                    <button
                      type="button"
                      onClick={() => onDay(d)}
                      data-testid="day-more"
                      className="w-full border-t border-line/60 px-4 py-2 text-left text-[10.5px] text-muted transition hover:bg-paper/60 hover:text-ink"
                    >
                      + {b.timed.length - 6} {lang === "zh" ? "個節目" : "more programmes"} ·{" "}
                      {lang === "zh" ? "看全日" : "see all"}
                    </button>
                  )}

                  <OngoingSection
                    bucket={b.ongoing}
                    iso={d}
                    lang={lang}
                    onOpen={onOpen}
                    onDay={onDay}
                    saved={saved}
                    onToggleSave={onToggleSave}
                    limit={4}
                  />
                </section>
              );
            })}
          </div>

          <div className="mt-9 flex items-baseline justify-between gap-3">
            <h2 className="font-serif text-[22px] tracking-tight sm:text-[26px]">{T.upcoming[lang]}</h2>
            <p className="text-[10.5px] text-muted">
              {formatDate(afterWeekend[0] ?? addDays(today, 3), lang)} —{" "}
              {formatDate(afterWeekend[afterWeekend.length - 1] ?? addDays(today, 13), lang)}
            </p>
          </div>

          <div className="mt-3 space-y-2.5" data-testid="upcoming-list">
            {afterWeekend.map((d) => {
              const b = bucket(d);
              return (
                <section key={d} className="overflow-hidden rounded-xl border border-line bg-white">
                  <header className="flex items-center justify-between gap-2 border-b border-line/70 bg-paper/40 px-4 py-2">
                    <h3 className="font-serif text-[14px]">
                      {d === addDays(today, 1) ? `${T.tomorrow[lang]} · ` : ""}
                      {formatDate(d, lang)}
                    </h3>
                    <span className="text-[10px] tabular-nums text-muted">
                      {b.timed.length} {lang === "zh" ? "個節目" : "programmes"}
                      {b.ongoing.length > 0 && ` · ${b.ongoing.length} ${lang === "zh" ? "展出中" : "ongoing"}`}
                    </span>
                  </header>
                  <ul className="divide-y divide-line/60">
                    {b.timed.slice(0, 5).map((e) => (
                      <DayRow
                        key={e.id}
                        event={e}
                        iso={d}
                        lang={lang}
                        onOpen={() => onOpen(e.id)}
                        saved={saved.has(e.id)}
                        onToggleSave={() => onToggleSave(e.id)}
                      />
                    ))}
                  </ul>
                  {b.timed.length > 5 && (
                    <button
                      type="button"
                      onClick={() => onDay(d)}
                      className="w-full border-t border-line/60 px-4 py-1.5 text-left text-[10px] text-muted hover:text-ink"
                    >
                      + {b.timed.length - 5} {lang === "zh" ? "個節目" : "more"}
                    </button>
                  )}
                  <OngoingSection
                    bucket={b.ongoing}
                    iso={d}
                    lang={lang}
                    onOpen={onOpen}
                    onDay={onDay}
                    saved={saved}
                    onToggleSave={onToggleSave}
                    limit={3}
                  />
                </section>
              );
            })}
          </div>

          {afterWeekend.length === 0 && (
            <p className="mt-8 text-center text-[12px] text-faint">{T.noResults[lang]}</p>
          )}
        </>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-3 text-[10px] text-faint">
        <span className="inline-flex items-center gap-1.5">
          <GenreBadge genre="music" lang={lang} compact />
          {lang === "zh" ? "按場次時間排序" : "sorted by start time"}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <FreeBadge lang={lang} />
          {lang === "zh" ? "免費節目" : "free entry"}
        </span>
      </div>
    </div>
  );
}
