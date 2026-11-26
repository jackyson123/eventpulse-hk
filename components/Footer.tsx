"use client";

import { T } from "@/lib/i18n";
import type { DatasetMeta, Lang } from "@/lib/types";

export default function Footer({ lang, meta }: { lang: Lang; meta: DatasetMeta }) {
  return (
    <footer className="relative z-10 border-t border-line bg-paper">
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="font-serif text-[17px] tracking-tight">{T.brand.zh}</p>
            <p className="mt-1 text-[9.5px] uppercase tracking-[0.3em] text-faint">EventPulse HK · 2026</p>
            <p className="mt-3 max-w-md text-[10.5px] leading-relaxed text-muted">{T.sourceNote[lang]}</p>
          </div>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-2 text-[10px] text-muted sm:text-right">
            <div>
              <dt className="uppercase tracking-[0.18em] text-faint">Data</dt>
              <dd className="mt-0.5">{meta.source === "live" ? T.live[lang] : T.fallback[lang]}</dd>
            </div>
            <div>
              <dt className="uppercase tracking-[0.18em] text-faint">{T.statUpdated[lang]}</dt>
              <dd className="mt-0.5 tabular-nums">{meta.updatedAtHKT}</dd>
            </div>
            <div>
              <dt className="uppercase tracking-[0.18em] text-faint">Licence</dt>
              <dd className="mt-0.5">MIT</dd>
            </div>
            <div>
              <dt className="uppercase tracking-[0.18em] text-faint">Code</dt>
              <dd className="mt-0.5">
                <a
                  href="https://github.com/jackyson123/eventpulse-hk"
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-line underline-offset-2 hover:text-ink"
                >
                  GitHub
                </a>
              </dd>
            </div>
          </dl>
        </div>
        <div className="mt-7 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3 text-[9.5px] text-faint">
          <p>{T.footerData[lang]}</p>
          <p>{T.footerBuilt[lang]}</p>
        </div>
      </div>
    </footer>
  );
}
