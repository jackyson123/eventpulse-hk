"use client";

import { BookmarkIcon, CheckIcon, ChevronDownIcon, CloseIcon, SearchIcon } from "@/components/Icons";
import { DISTRICTS, GENRES, GENRE_ORDER, REGIONS } from "@/lib/categories";
import { T } from "@/lib/i18n";
import { activeFilterCount } from "@/lib/filters";
import type { FilterState, GenreId, Lang, RegionId } from "@/lib/types";

function Toggle({
  active,
  onClick,
  children,
  testId,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  testId?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      data-testid={testId}
      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[11.5px] font-medium transition ${
        active
          ? "border-ink bg-ink text-paper"
          : "border-line bg-white text-muted hover:border-ink/30 hover:text-ink"
      }`}
    >
      {active && <CheckIcon className="h-3 w-3" />}
      {children}
    </button>
  );
}

function Select({
  label,
  value,
  onChange,
  children,
  testId,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
  testId?: string;
  disabled?: boolean;
}) {
  return (
    <div className="relative inline-flex h-8 shrink-0 items-center">
      <span className="pointer-events-none absolute left-3 text-[11px] text-faint">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        data-testid={testId}
        disabled={disabled}
        aria-label={label}
        className={`h-8 w-full appearance-none rounded-full border border-line bg-white pl-[calc(0.75rem+var(--label-w,2.6rem))] pr-7 text-[11.5px] font-medium text-ink outline-none transition hover:border-ink/30 focus:border-ink/40 disabled:opacity-50`}
        style={{ ["--label-w" as string]: `${label.length * 0.72 + 0.4}rem` }}
      >
        {children}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute right-2.5 h-3 w-3 text-faint" />
    </div>
  );
}

export default function FilterBar({
  lang,
  filters,
  onChange,
  onClear,
  counts,
  savedCount,
  resultCount,
}: {
  lang: Lang;
  filters: FilterState;
  onChange: (patch: Partial<FilterState>) => void;
  onClear: () => void;
  counts: Record<string, number>;
  savedCount: number;
  resultCount: number;
}) {
  const active = activeFilterCount(filters);
  const districts = DISTRICTS.filter((d) => filters.region === "all" || d.region === filters.region);

  return (
    <section className="mx-auto mt-5 max-w-[1400px] px-4 sm:px-6 lg:mt-6 lg:px-10">
      <div className="rounded-2xl border border-line bg-white/75 p-2.5 shadow-card backdrop-blur-sm sm:p-3">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-line bg-paper/70 px-3 lg:max-w-[400px] focus-within:border-ink/30 focus-within:bg-white">
            <SearchIcon className="h-3.5 w-3.5 shrink-0 text-faint" />
            <input
              type="search"
              value={filters.q}
              onChange={(e) => onChange({ q: e.target.value })}
              placeholder={T.search[lang]}
              aria-label={T.searchLabel[lang]}
              data-testid="search-input"
              className="h-9 w-full min-w-0 bg-transparent text-[13px] text-ink outline-none placeholder:text-faint"
            />
            {filters.q && (
              <button
                type="button"
                onClick={() => onChange({ q: "" })}
                aria-label={T.clear[lang]}
                className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-faint hover:bg-ink/5 hover:text-ink"
              >
                <CloseIcon className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 lg:ml-auto">
            <Toggle
              active={filters.weekend}
              onClick={() => onChange({ weekend: !filters.weekend })}
              testId="filter-weekend"
            >
              {T.thisWeekend[lang]}
            </Toggle>
            <Toggle active={filters.free} onClick={() => onChange({ free: !filters.free })} testId="filter-free">
              {T.freeOnly[lang]}
            </Toggle>
            <Toggle
              active={filters.favourites}
              onClick={() => onChange({ favourites: !filters.favourites })}
              testId="filter-saved"
            >
              <BookmarkIcon filled={filters.favourites} className="h-3 w-3" />
              {T.favourites[lang]}
              {savedCount > 0 && <span className="tabular-nums opacity-70">{savedCount}</span>}
            </Toggle>

            <span aria-hidden className="mx-0.5 hidden h-5 w-px bg-line sm:block" />

            <Select
              label={T.region[lang]}
              value={filters.region}
              testId="filter-region"
              onChange={(v) =>
                onChange({ region: v as RegionId | "all", district: "all" })
              }
            >
              <option value="all">{T.allRegions[lang]}</option>
              {REGIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r[lang]}
                </option>
              ))}
            </Select>

            <Select
              label={T.district[lang]}
              value={filters.district}
              testId="filter-district"
              onChange={(v) => onChange({ district: v })}
            >
              <option value="all">{T.allDistricts[lang]}</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d[lang]}
                </option>
              ))}
            </Select>

            {active > 0 && (
              <button
                type="button"
                onClick={onClear}
                data-testid="clear-filters"
                className="inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-muted underline decoration-line underline-offset-4 transition hover:text-ink"
              >
                {T.clearAll[lang]}
                <span className="rounded-full bg-ink px-1.5 text-[10px] text-paper">{active}</span>
              </button>
            )}
          </div>
        </div>

        <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          <button
            type="button"
            onClick={() => onChange({ genre: "all" })}
            data-testid="genre-all"
            aria-pressed={filters.genre === "all"}
            className={`inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[11px] transition ${
              filters.genre === "all"
                ? "border-ink bg-ink text-paper"
                : "border-line bg-white text-muted hover:border-ink/30 hover:text-ink"
            }`}
          >
            {T.allGenres[lang]}
            <span className="tabular-nums opacity-60">{counts.all ?? 0}</span>
          </button>

          {GENRE_ORDER.filter((g) => (counts[g] ?? 0) > 0).map((g) => {
            const meta = GENRES[g as GenreId];
            const on = filters.genre === g;
            return (
              <button
                key={g}
                type="button"
                onClick={() => onChange({ genre: on ? "all" : (g as GenreId) })}
                data-testid={`genre-${g}`}
                data-active={on}
                aria-pressed={on}
                className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[11px] transition"
                style={{
                  borderColor: on ? meta.color : undefined,
                  backgroundColor: on ? meta.pale : undefined,
                  color: on ? meta.color : undefined,
                }}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
                {meta[lang]}
                <span className="tabular-nums opacity-55">{counts[g] ?? 0}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 px-0.5">
        <p className="text-[11px] tracking-wide text-muted">
          <span data-testid="result-count" className="font-serif text-[15px] text-ink tabular-nums">
            {resultCount.toLocaleString("en-HK")}
          </span>{" "}
          {T.results[lang]}
        </p>
        <p className="text-[10px] text-faint">{T.venueGroupNote[lang]}</p>
      </div>
    </section>
  );
}
