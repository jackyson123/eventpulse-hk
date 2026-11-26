"use client";

import { GENRES } from "@/lib/categories";
import { priceLabel } from "@/lib/display";
import type { EventItem, GenreId, Lang } from "@/lib/types";

export function GenreBadge({
  genre,
  lang,
  compact = false,
}: {
  genre: GenreId;
  lang: Lang;
  compact?: boolean;
}) {
  const meta = GENRES[genre];
  return (
    <span
      data-genre={genre}
      className={`inline-flex items-center gap-1.5 rounded-full font-medium ${
        compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]"
      }`}
      style={{ backgroundColor: meta.pale, color: meta.color }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
      {meta[lang]}
    </span>
  );
}

export function FreeBadge({ lang }: { lang: Lang }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-pale px-2 py-0.5 text-[10px] font-semibold text-emerald-deep ring-1 ring-emerald/15">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald" />
      {lang === "zh" ? "免費入場" : "Free"}
    </span>
  );
}

export function PriceTag({ event, lang }: { event: EventItem; lang: Lang }) {
  if (event.isFree) return <FreeBadge lang={lang} />;
  const label = priceLabel(event, lang);
  const tbc = !event.priceC && !event.priceE;
  return (
    <span
      className={`inline-flex max-w-[132px] items-center truncate rounded-full px-2 py-0.5 text-[10px] ${
        tbc ? "bg-ink/5 text-faint" : "bg-ink/5 text-ink/80"
      }`}
      title={label}
    >
      {label}
    </span>
  );
}

export function CountBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-paper2 px-2 py-0.5 text-[10px] font-medium text-muted">{children}</span>
  );
}
