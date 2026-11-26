"use client";

import EventCard from "@/components/EventCard";
import { T } from "@/lib/i18n";
import type { EventItem, Lang } from "@/lib/types";

export default function EventWall({
  events,
  total,
  lang,
  saved,
  onToggleSave,
  onOpen,
  onIcs,
  onMore,
  onClear,
}: {
  events: EventItem[];
  total: number;
  lang: Lang;
  saved: Set<string>;
  onToggleSave: (id: string) => void;
  onOpen: (id: string) => void;
  onIcs: (event: EventItem) => void;
  onMore: () => void;
  onClear: () => void;
}) {
  if (!total) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-16 text-center sm:px-6 lg:px-10">
        <p className="font-serif text-[22px] text-ink">{T.noResults[lang]}</p>
        <p className="mt-2 text-[12px] text-muted">{T.noResultsHint[lang]}</p>
        <button
          type="button"
          onClick={onClear}
          className="mt-5 rounded-full border border-line bg-white px-4 py-2 text-[12px] font-medium text-ink transition hover:border-ink/30"
        >
          {T.clearAll[lang]}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-12 pt-4 sm:px-6 lg:px-10">
      <div
        data-testid="event-grid"
        className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3"
      >
        {events.map((event) => (
          <EventCard
            key={event.id}
            event={event}
            lang={lang}
            saved={saved.has(event.id)}
            onToggleSave={() => onToggleSave(event.id)}
            onOpen={() => onOpen(event.id)}
            onIcs={() => onIcs(event)}
          />
        ))}
      </div>

      {events.length < total && (
        <div className="mt-7 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={onMore}
            data-testid="load-more"
            className="rounded-full border border-line bg-white px-5 py-2 text-[12px] font-medium text-ink transition hover:border-ink/30 hover:shadow-sm"
          >
            {T.showMore[lang]}
          </button>
          <p className="text-[10px] text-faint tabular-nums">
            {T.showing[lang]} {events.length} {T.of[lang]} {total}
          </p>
        </div>
      )}
    </div>
  );
}
