"use client";

import { RefreshIcon, SpinnerIcon } from "@/components/Icons";
import { T } from "@/lib/i18n";
import type { DatasetMeta, Lang, ViewId } from "@/lib/types";

const VIEW_TABS: { id: ViewId; zh: string; en: string }[] = [
  { id: "cards", zh: T.viewCards.zh, en: T.viewCards.en },
  { id: "calendar", zh: T.viewCalendar.zh, en: T.viewCalendar.en },
  { id: "map", zh: T.viewMap.zh, en: T.viewMap.en },
];

export default function Header({
  lang,
  view,
  meta,
  onLang,
  onView,
  onRefresh,
  refreshing,
}: {
  lang: Lang;
  view: ViewId;
  meta: DatasetMeta;
  onLang: (lang: Lang) => void;
  onView: (view: ViewId) => void;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const time = meta.updatedAtHKT.match(/(\d{2}:\d{2})/)?.[1] ?? "";
  const live = meta.source === "live";

  const tabs = (
    <nav
      aria-label={lang === "zh" ? "檢視模式" : "View mode"}
      className="flex w-full items-center gap-1 rounded-full bg-paper2/80 p-1 md:w-auto"
      data-testid="view-tabs"
    >
      {VIEW_TABS.map((v) => (
        <button
          key={v.id}
          type="button"
          data-view={v.id}
          data-active={view === v.id}
          onClick={() => onView(v.id)}
          aria-pressed={view === v.id}
          className={`flex-1 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-medium transition md:flex-none ${
            view === v.id ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"
          }`}
        >
          {lang === "zh" ? v.zh : v.en}
        </button>
      ))}
    </nav>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-3 py-2 sm:px-6 md:h-16 md:flex-nowrap md:gap-3 md:py-0 lg:px-10">
        <a href="#top" className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden
            className="grid h-8 w-8 shrink-0 place-items-center rounded-[7px] bg-ink font-serif text-[15px] leading-none text-paper sm:h-9 sm:w-9"
          >
            EP
          </span>
          <span className="min-w-0">
            <span className="block truncate font-serif text-[15px] leading-none tracking-tight sm:text-base">
              {T.brand.zh}
            </span>
            <span className="mt-1 block text-[8px] uppercase tracking-[0.3em] text-faint sm:text-[9px]">
              EventPulse HK
            </span>
          </span>
        </a>

        <div className="order-3 w-full md:order-none md:w-auto">{tabs}</div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <span
            data-testid="source-status"
            data-source={meta.source}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-medium sm:px-2.5 ${
              live
                ? "border-emerald/20 bg-emerald-pale text-emerald-deep"
                : "border-amber-300/60 bg-amber-50 text-amber-800"
            }`}
            title={meta.source === "fallback" ? T.fallbackNote[lang] : T.sourceNote[lang]}
          >
            <span className="relative flex h-1.5 w-1.5">
              {live && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald opacity-60" />
              )}
              <span
                className={`relative inline-flex h-1.5 w-1.5 rounded-full ${live ? "bg-emerald" : "bg-amber-600"}`}
              />
            </span>
            {live ? T.live[lang] : T.fallback[lang]}
            <span className="hidden text-[9px] opacity-70 sm:inline">{time} HKT</span>
          </span>

          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            data-testid="refresh-button"
            aria-label={T.refresh[lang]}
            title={`${T.refresh[lang]} · ${meta.updatedAtHKT}`}
            className="grid h-8 w-8 place-items-center rounded-full border border-line bg-white/70 text-muted transition hover:text-ink disabled:opacity-60"
          >
            {refreshing ? <SpinnerIcon className="h-3.5 w-3.5" /> : <RefreshIcon className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => onLang(lang === "zh" ? "en" : "zh")}
            data-testid="lang-toggle"
            aria-label={T.langToggleLabel[lang]}
            className="h-8 rounded-full border border-line bg-white/70 px-2.5 text-[11px] font-semibold tracking-wide text-ink transition hover:border-ink/30"
          >
            {T.langToggle[lang]}
          </button>
        </div>
      </div>

    </header>
  );
}
