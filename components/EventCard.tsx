"use client";

import { BookmarkIcon, DownloadIcon } from "@/components/Icons";
import { GenreBadge, PriceTag } from "@/components/Badges";
import { formatDayNumber, timesLabel, weekdayName } from "@/lib/dates";
import { districtLabel } from "@/lib/categories";
import { primaryTitle, secondaryTitle, venueLabel } from "@/lib/display";
import { T } from "@/lib/i18n";
import type { EventItem, Lang } from "@/lib/types";

export function DateBlock({ iso, lang }: { iso: string | null; lang: Lang }) {
  if (!iso) {
    return (
      <div className="w-11 shrink-0 border-r border-line pr-2.5 text-center">
        <p className="font-serif text-[15px] leading-tight text-faint">—</p>
        <p className="mt-1 text-[8.5px] uppercase tracking-[0.1em] text-faint">{T.dateTbc[lang]}</p>
      </div>
    );
  }
  const d = formatDayNumber(iso);
  return (
    <div className="w-11 shrink-0 border-r border-line pr-2.5 text-center" aria-hidden>
      <p className="font-serif text-[23px] leading-none tabular-nums text-ink">{d.day}</p>
      <p className="mt-1 text-[8.5px] uppercase tracking-[0.12em] text-faint">
        {lang === "zh" ? d.month : d.monthEn}
      </p>
      <p className="mt-0.5 text-[9px] text-muted">
        {lang === "zh" ? weekdayName(iso, "zh").replace("星期", "") : weekdayName(iso, "en")}
      </p>
    </div>
  );
}

function IconAction({
  label,
  onClick,
  active,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`grid h-7 w-7 place-items-center rounded-full transition ${
        active ? "bg-emerald-pale text-emerald-deep" : "text-faint hover:bg-ink/5 hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

export default function EventCard({
  event,
  lang,
  saved,
  onToggleSave,
  onOpen,
  onIcs,
}: {
  event: EventItem;
  lang: Lang;
  saved: boolean;
  onToggleSave: () => void;
  onOpen: () => void;
  onIcs: () => void;
}) {
  const title = primaryTitle(event, lang);
  const alt = secondaryTitle(event, lang);
  const venue = venueLabel(event, lang);
  const times = event.occurrences.find((o) => o.date === event.nextDate)?.times ?? [];
  const extra = event.occurrences.length > 1 ? event.occurrences.length : 0;

  return (
    <div
      role="button"
      tabIndex={0}
      data-testid="event-card"
      data-event-id={event.id}
      data-genre={event.genre}
      data-free={event.isFree}
      data-region={event.region ?? ""}
      data-district={event.district ?? ""}
      aria-label={title}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      className="group flex cursor-pointer flex-col rounded-xl border border-line bg-white p-4 text-left shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30 sm:p-5"
    >
      <div className="flex items-start justify-between gap-2">
        <GenreBadge genre={event.genre} lang={lang} />
        <PriceTag event={event} lang={lang} />
      </div>

      <div className="mt-3 flex flex-1 gap-3">
        <DateBlock iso={event.nextDate} lang={lang} />
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-3 break-words font-serif text-[16px] leading-[1.4] text-ink sm:text-[16.5px]">
            {title}
          </h3>
          {alt && (
            <p className="mt-1 line-clamp-1 text-[10px] uppercase tracking-[0.06em] text-faint">{alt}</p>
          )}
          <p className="mt-2 text-[11px] text-muted">
            {event.nextDate ? (times.length ? timesLabel(times, lang) : "") : T.dateTbc[lang]}
            {extra > 1 && (
              <span className="ml-1.5 rounded-full bg-paper2 px-1.5 py-0.5 text-[9.5px] text-muted">
                {lang === "zh" ? `${extra} 場` : `${extra} dates`}
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="mt-3.5 flex items-end justify-between gap-2 border-t border-line/70 pt-2.5">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-medium text-ink/85">{venue}</p>
          <p className="mt-0.5 truncate text-[10px] text-faint">
            {[districtLabel(event.district, lang), event.cat1 === "inc9" ? (lang === "zh" ? "免費文娛" : "Free programme") : ""]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <IconAction label={saved ? T.saved[lang] : T.save[lang]} onClick={onToggleSave} active={saved}>
            <BookmarkIcon filled={saved} className="h-3.5 w-3.5" />
          </IconAction>
          <IconAction label={T.addToCalendar[lang]} onClick={onIcs}>
            <DownloadIcon className="h-3.5 w-3.5" />
          </IconAction>
        </div>
      </div>
    </div>
  );
}
