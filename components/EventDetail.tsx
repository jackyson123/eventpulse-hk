"use client";

import { useEffect } from "react";
import { ArrowUpRightIcon, BookmarkIcon, CalendarIcon, CloseIcon, DownloadIcon, MapIcon, PhoneIcon, TicketIcon } from "@/components/Icons";
import { GenreBadge, PriceTag } from "@/components/Badges";
import { formatDate, timesLabel } from "@/lib/dates";
import {
  dateSummary,
  hostLabel,
  isUrbtix,
  primaryTitle,
  secondaryTitle,
  venueLabel,
} from "@/lib/display";
import { T } from "@/lib/i18n";
import { genreLabel, cat1Label, categoryLabel, districtLabel } from "@/lib/categories";
import type { EventItem, Lang } from "@/lib/types";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[9px] uppercase tracking-[0.2em] text-faint">{label}</dt>
      <dd className="mt-1 break-words text-[12.5px] leading-relaxed text-ink">{children}</dd>
    </div>
  );
}

function LinkRow({
  href,
  label,
  hint,
  Icon,
}: {
  href: string;
  label: string;
  hint?: string;
  Icon: typeof TicketIcon;
}) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="group flex items-center justify-between gap-3 rounded-lg border border-line bg-white px-3 py-2.5 transition hover:border-ink/25"
    >
      <span className="flex min-w-0 items-center gap-2.5">
        <Icon className="h-4 w-4 shrink-0 text-muted" />
        <span className="min-w-0">
          <span className="block text-[12px] font-medium text-ink">{label}</span>
          {hint && <span className="block truncate text-[10px] text-faint">{hint}</span>}
        </span>
      </span>
      <ArrowUpRightIcon className="h-3.5 w-3.5 shrink-0 text-faint transition group-hover:text-ink" />
    </a>
  );
}

export default function EventDetail({
  event,
  lang,
  saved,
  onClose,
  onToggleSave,
  onIcs,
  today,
}: {
  event: EventItem;
  lang: Lang;
  saved: boolean;
  onClose: () => void;
  onToggleSave: () => void;
  onIcs: () => void;
  today: string;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  const title = primaryTitle(event, lang);
  const alt = secondaryTitle(event, lang);
  const venue = venueLabel(event, lang);
  const desc = (lang === "zh" ? event.descC : event.descE) || event.descC || event.descE;
  const remark = (lang === "zh" ? event.remarkC : event.remarkE) || event.remarkC || event.remarkE;
  const age = (lang === "zh" ? event.ageLimitC : event.ageLimitE) || event.ageLimitC || event.ageLimitE;
  const presenter = (lang === "zh" ? event.presenterC : event.presenterE) || event.presenterC || event.presenterE;
  const ticketUrl = event.ticketUrlC || event.ticketUrlE;
  const detailUrl = event.urlC || event.urlE;
  const upcoming = event.occurrences.filter((o) => o.date >= today).slice(0, 8);
  const mapsHref =
    event.lat && event.lng
      ? `https://www.google.com/maps/search/?api=1&query=${event.lat},${event.lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue)}`;
  const osmHref =
    event.lat && event.lng ? `https://www.openstreetmap.org/?mlat=${event.lat}&mlon=${event.lng}#map=18/${event.lat}/${event.lng}` : "";

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="event-title">
      <div
        className="absolute inset-0 bg-ink/45"
        onClick={onClose}
        aria-hidden
      />
      <div
        data-testid="event-detail"
        className="relative flex h-full w-full flex-col overflow-y-auto bg-paper shadow-[-24px_0_60px_-30px_rgba(26,26,26,0.5)] animate-drawer-in sm:max-w-[560px]"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-paper/95 px-4 py-2.5 backdrop-blur sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <GenreBadge genre={event.genre} lang={lang} compact />
            <span className="truncate text-[10px] text-faint">
              {cat1Label(event.cat1, lang) || genreLabel(event.genre, lang)}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onIcs}
              data-testid="detail-ics"
              className="grid h-8 w-8 place-items-center rounded-full border border-line bg-white text-muted transition hover:text-ink"
              aria-label={T.addToCalendar[lang]}
              title={T.addToCalendar[lang]}
            >
              <DownloadIcon className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              data-testid="detail-close"
              className="grid h-8 w-8 place-items-center rounded-full border border-line bg-white text-ink transition hover:bg-paper2"
              aria-label={T.close[lang]}
              title={`${T.close[lang]} · ${T.keyboardHint[lang]}`}
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <article className="px-4 pb-10 pt-5 sm:px-5">
          <p className="text-[10px] uppercase tracking-[0.2em] text-faint">
            {event.nextDate ? formatDate(event.nextDate, lang, "long") : T.dateTbc[lang]}
            {event.recurring ? ` · ${T.everyWeek[lang]}` : ""}
          </p>
          <h2 id="event-title" className="mt-2 break-words font-serif text-[24px] leading-[1.25] tracking-tight sm:text-[27px]">
            {title}
          </h2>
          {alt && <p className="mt-2 break-words text-[11.5px] uppercase tracking-[0.05em] text-muted">{alt}</p>}
          {presenter && <p className="mt-3 text-[11.5px] text-muted">{presenter}</p>}

          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            <PriceTag event={event} lang={lang} />
            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] text-muted ring-1 ring-line">
              {categoryLabel(event.cat2, event.cat1, lang)}
            </span>
            {event.occurrences.length > 1 && (
              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] text-muted ring-1 ring-line">
                {event.occurrences.length} {lang === "zh" ? "場" : "dates"}
              </span>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-line bg-white p-3.5">
            <button
              type="button"
              onClick={onToggleSave}
              data-testid="detail-save"
              aria-pressed={saved}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-[12px] font-medium transition ${
                saved
                  ? "border-emerald/25 bg-emerald-pale text-emerald-deep"
                  : "border-line bg-paper/60 text-ink hover:border-ink/25"
              }`}
            >
              <BookmarkIcon filled={saved} className="h-3.5 w-3.5" />
              {saved ? T.saved[lang] : T.save[lang]}
            </button>
            <button
              type="button"
              onClick={onIcs}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-line bg-paper/60 px-2 py-2 text-[12px] font-medium text-ink transition hover:border-ink/25"
            >
              <CalendarIcon className="h-3.5 w-3.5" />
              {lang === "zh" ? "加入日曆" : "Add to calendar"}
            </button>
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4">
            <div className="col-span-2">
              <Field label={T.dateTime[lang]}>
                <span className="block">{dateSummary(event, lang)}</span>
                {upcoming.length > 0 && (
                  <span className="mt-1.5 flex flex-wrap gap-1" data-testid="detail-occurrences">
                    {upcoming.map((o) => (
                      <span
                        key={o.date}
                        className="rounded-md bg-white px-1.5 py-0.5 text-[10.5px] tabular-nums text-muted ring-1 ring-line"
                      >
                        {formatDate(o.date, lang)}
                        {o.times.length ? ` ${timesLabel(o.times, lang)}` : ""}
                      </span>
                    ))}
                    {event.occurrences.length > upcoming.length && (
                      <span className="px-1 text-[10px] text-faint">
                        +{event.occurrences.length - upcoming.length}
                      </span>
                    )}
                  </span>
                )}
              </Field>
            </div>

            <Field label={T.venue[lang]}>
              <span className="block">{venue || "—"}</span>
              {event.district && <span className="mt-0.5 block text-[10.5px] text-muted">{districtLabel(event.district, lang)}</span>}
            </Field>
            <Field label={T.price[lang]}>{event.isFree ? T.freeBadge[lang] : event.priceC || event.priceE || T.priceTbc[lang]}</Field>
            {age && <Field label={T.ageLimit[lang]}>{age}</Field>}
            {event.enquiry && (
              <Field label={T.enquiry[lang]}>
                <a href={`tel:${event.enquiry.replace(/\s+/g, "")}`} className="inline-flex items-center gap-1 hover:text-emerald-deep">
                  <PhoneIcon className="h-3 w-3" />
                  {event.enquiry}
                </a>
              </Field>
            )}
            {!age && !event.enquiry && (
              <Field label={T.category[lang]}>{categoryLabel(event.cat2, event.cat1, lang)}</Field>
            )}
          </dl>

          <section className="mt-5 rounded-xl border border-line bg-white p-3.5">
            <p className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.2em] text-faint">
              <MapIcon className="h-3 w-3" />
              {T.venueAddress[lang]}
            </p>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink">{event.address || venue || "—"}</p>
            <div className="mt-2 flex flex-wrap gap-2 text-[10.5px]">
              <a
                href={mapsHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-muted transition hover:border-ink/25 hover:text-ink"
              >
                Google Maps <ArrowUpRightIcon className="h-3 w-3" />
              </a>
              {osmHref && (
                <a
                  href={osmHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-muted transition hover:border-ink/25 hover:text-ink"
                >
                  OpenStreetMap <ArrowUpRightIcon className="h-3 w-3" />
                </a>
              )}
            </div>
          </section>

          {desc && (
            <section className="mt-5">
              <h3 className="text-[9px] uppercase tracking-[0.2em] text-faint">{T.description[lang]}</h3>
              <p className="mt-2 whitespace-pre-line break-words text-[12.5px] leading-relaxed text-ink/85">{desc}</p>
            </section>
          )}

          {(ticketUrl || detailUrl) && (
            <section className="mt-5 space-y-2">
              {ticketUrl && (
                <LinkRow
                  href={ticketUrl}
                  label={isUrbtix(ticketUrl) ? (lang === "zh" ? "城市售票網 URBTIX" : "URBTIX ticketing") : T.bookNow[lang]}
                  hint={hostLabel(ticketUrl)}
                  Icon={TicketIcon}
                />
              )}
              {detailUrl && (
                <LinkRow
                  href={detailUrl}
                  label={isUrbtix(detailUrl) ? (lang === "zh" ? "城市售票網 URBTIX" : "URBTIX ticketing") : T.programmePage[lang]}
                  hint={hostLabel(detailUrl)}
                  Icon={ArrowUpRightIcon}
                />
              )}
            </section>
          )}

          {remark && (
            <section className="mt-5 rounded-xl bg-paper2/70 p-3">
              <h3 className="text-[9px] uppercase tracking-[0.2em] text-faint">{T.remarks[lang]}</h3>
              <p className="mt-1.5 whitespace-pre-line break-words text-[11.5px] leading-relaxed text-muted">{remark}</p>
            </section>
          )}

          <footer className="mt-6 border-t border-line pt-3 text-[9.5px] leading-relaxed text-faint">
            {T.sourceNote[lang]}
          </footer>
        </article>
      </div>
    </div>
  );
}
