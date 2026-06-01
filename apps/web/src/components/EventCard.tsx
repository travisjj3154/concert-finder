"use client";

import { clsx } from "clsx";
import type { ScoredEvent } from "@/lib/api";
import { compactModeLabel } from "@/lib/mode-labels";

const CATEGORY_CHIP: Record<string, { label: string; className: string }> = {
  safe_bet: {
    label: "Safe Bet",
    className: "border-emerald-500/30 bg-emerald-500/12 text-emerald-200",
  },
  stretch_pick: {
    label: "Stretch Pick",
    className: "border-sky-500/30 bg-sky-500/12 text-sky-100",
  },
  regular: { label: "", className: "" },
};

export function EventCard({ event }: { event: ScoredEvent }) {
  const chip = CATEGORY_CHIP[event.category];
  const date = new Date(event.date).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const anchorLabel = compactModeLabel(event.driver_mode);

  return (
    <article className="group rounded-[24px] border border-slate-800 bg-slate-950/70 p-5 shadow-[0_24px_80px_rgba(2,6,23,0.28)] transition-all hover:border-slate-700 hover:bg-slate-950">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <p className="text-sm font-medium text-slate-400">
            {date} - {event.venue}
          </p>
          <div className="space-y-1">
            {event.artists.map((artist) => (
              <p
                key={artist.name}
                className={clsx(
                  "font-medium tracking-tight",
                  artist.billing_position === 0 ? "text-xl text-white" : "text-sm text-slate-400",
                  artist.is_match_driver &&
                    "underline decoration-dotted decoration-slate-500 underline-offset-4",
                )}
              >
                {artist.name}
              </p>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-end gap-2">
          {chip.label && (
            <span
              className={clsx(
                "rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em]",
                chip.className,
              )}
            >
              {chip.label}
            </span>
          )}
          <div className="rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1 text-xs font-medium text-slate-300">
            {(event.score * 100).toFixed(0)}% match
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {event.style_tags.slice(0, 4).map((tag) => (
          <span
            key={tag}
            className="rounded-full border border-slate-800 bg-slate-900/70 px-2.5 py-1 text-xs text-slate-300"
          >
            {tag}
          </span>
        ))}
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Based on your artists
          </p>
          <p className="text-sm text-slate-200">{anchorLabel}</p>
          {event.explanation && (
            <p className="text-sm italic leading-relaxed text-slate-400">{event.explanation}</p>
          )}
        </div>

        <div className="flex items-center gap-3 text-sm text-slate-400">
          {event.price_min != null && (
            <span className="rounded-full border border-slate-800 bg-slate-900/75 px-3 py-1 text-xs font-medium text-slate-300">
              ${event.price_min}
              {event.price_max != null ? `-$${event.price_max}` : "+"}
            </span>
          )}
          {event.ticket_url && (
            <a
              href={event.ticket_url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-sky-200 transition-colors hover:border-sky-300/60 hover:bg-sky-400/15"
            >
              Tickets
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
