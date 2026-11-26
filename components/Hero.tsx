"use client";

import { formatDate } from "@/lib/dates";
import { T } from "@/lib/i18n";
import type { DatasetMeta, Lang } from "@/lib/types";

function Stat({ value, label, hint }: { value: string; label: string; hint?: string }) {
  return (
    <div className="min-w-0 px-2.5 first:pl-0 last:pr-0 sm:px-5">
      <dt className="text-[9px] uppercase tracking-[0.22em] text-faint">{label}</dt>
      <dd className="mt-1 font-serif text-[21px] leading-none tracking-tight tabular-nums sm:mt-1.5 sm:text-[32px]">
        {value}
      </dd>
      {hint && <p className="mt-1.5 truncate text-[10px] text-muted">{hint}</p>}
    </div>
  );
}

export default function Hero({
  lang,
  meta,
  today,
  freeCount,
}: {
  lang: Lang;
  meta: DatasetMeta;
  today: string;
  freeCount: number;
}) {
  return (
    <section id="top" className="relative mx-auto max-w-[1400px] px-4 pt-4 sm:px-6 sm:pt-9 lg:px-10 lg:pt-12">
      <div className="hidden items-center justify-between gap-4 text-[9px] uppercase tracking-[0.28em] text-faint sm:flex">
        <span>{T.issue[lang]}</span>
        <span className="hidden sm:inline">{formatDate(today, lang, "long")}</span>
      </div>

      <div className="grid gap-4 sm:mt-5 sm:gap-8 lg:grid-cols-[1.55fr_1fr] lg:items-end lg:gap-12">
        <div className="min-w-0">
          <h1 className="font-serif text-[27px] leading-[1.12] tracking-tight text-ink sm:text-[46px] lg:text-[58px]">
            {lang === "zh" ? T.brand.zh : T.brand.en}
          </h1>
          <p className="mt-1.5 text-[9px] uppercase tracking-[0.34em] text-muted sm:mt-2 sm:text-[11px]">
            {lang === "zh" ? "EventPulse HK" : "香港藝文活動通"}
          </p>
          <p className="mt-2.5 max-w-xl text-[12px] leading-relaxed text-muted sm:mt-5 sm:text-sm">{T.heroBody[lang]}</p>
        </div>

        <dl className="grid grid-cols-3 divide-x divide-line border-y border-line py-2.5 sm:py-4">
          <Stat value={meta.eventCount.toLocaleString("en-HK")} label={T.statEvents[lang]} />
          <Stat value={freeCount.toLocaleString("en-HK")} label={T.statFree[lang]} hint={`${Math.round((freeCount / Math.max(meta.eventCount, 1)) * 100)}%`} />
          <Stat value={meta.venueCount.toLocaleString("en-HK")} label={T.statVenues[lang]} />
        </dl>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-2 text-[9.5px] text-faint sm:mt-9 sm:pt-3 sm:text-[10px]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1 w-1 rounded-full bg-emerald" />
          {T.statUpdated[lang]} · {meta.updatedAtHKT}
        </span>
        <span className="hidden sm:inline">·</span>
        <span className="hidden sm:inline">{T.eyebrow[lang]}</span>
      </div>
    </section>
  );
}
