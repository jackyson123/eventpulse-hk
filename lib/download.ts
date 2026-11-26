import { buildEventIcs, icsFileName } from "./ics";
import type { EventItem, Lang } from "./types";

/** Triggers a client-side .ics download for one programme. */
export function downloadEventIcs(event: EventItem, lang: Lang): void {
  const content = buildEventIcs(event, { lang });
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = icsFileName(event, lang);
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 3000);
}
