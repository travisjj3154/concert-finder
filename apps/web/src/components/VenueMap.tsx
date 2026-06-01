"use client";

import { useEffect, useMemo, useState } from "react";
import { clsx } from "clsx";
import type { ScoredEvent } from "@/lib/api";
import { compactModeLabel } from "@/lib/mode-labels";
import { EventCard } from "./EventCard";

type VenueMeta = {
  name: string;
  neighborhood: string;
  left: string;
  top: string;
};

const VENUE_LAYOUT: VenueMeta[] = [
  { name: "Sunset Tavern", neighborhood: "Ballard", left: "20%", top: "18%" },
  { name: "Tractor Tavern", neighborhood: "Ballard", left: "26%", top: "31%" },
  { name: "The Crocodile", neighborhood: "Belltown", left: "44%", top: "52%" },
  { name: "Neumos", neighborhood: "Capitol Hill", left: "66%", top: "32%" },
  { name: "Barboza", neighborhood: "Capitol Hill", left: "71%", top: "42%" },
  { name: "Chop Suey", neighborhood: "Capitol Hill", left: "78%", top: "56%" },
  { name: "Showbox SoDo", neighborhood: "SoDo", left: "47%", top: "75%" },
];

const FALLBACK_META: VenueMeta = {
  name: "Unknown venue",
  neighborhood: "Seattle",
  left: "50%",
  top: "50%",
};

export function VenueMap({ events }: { events: ScoredEvent[] }) {
  const venueEntries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const event of events) {
      counts.set(event.venue, (counts.get(event.venue) ?? 0) + 1);
    }

    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }));
  }, [events]);

  const [selectedVenue, setSelectedVenue] = useState<string>(venueEntries[0]?.name ?? "");

  useEffect(() => {
    if (!venueEntries.some((entry) => entry.name === selectedVenue)) {
      setSelectedVenue(venueEntries[0]?.name ?? "");
    }
  }, [selectedVenue, venueEntries]);

  const selectedEvents = events.filter((event) => event.venue === selectedVenue);
  const venueMeta = VENUE_LAYOUT.find((venue) => venue.name === selectedVenue) ?? {
    ...FALLBACK_META,
    name: selectedVenue || FALLBACK_META.name,
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <section className="relative overflow-hidden rounded-[32px] border border-slate-800 bg-slate-950/80 p-6 shadow-[0_24px_80px_rgba(2,6,23,0.28)]">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.12),transparent_36%),radial-gradient(circle_at_bottom_right,rgba(59,130,246,0.18),transparent_42%),linear-gradient(180deg,rgba(15,23,42,0.95),rgba(2,6,23,0.98))]" />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(148,163,184,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.06)_1px,transparent_1px)] bg-[size:34px_34px]" />

          <div className="relative space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-teal-300">
              Venue map
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              Pick a room, then see what is happening there.
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-slate-400">
              This view turns the Seattle venue list into a quick neighborhood map, so it is easier
              to decide if you want a Ballard night, a Capitol Hill run, or a one-off trip south.
            </p>
          </div>

          <div className="relative mt-6 min-h-[360px]">
            {[
              { label: "Ballard", left: "14%", top: "16%" },
              { label: "Belltown", left: "38%", top: "46%" },
              { label: "Capitol Hill", left: "63%", top: "22%" },
              { label: "SoDo", left: "45%", top: "86%" },
            ].map((label) => (
              <span
                key={label.label}
                className="pointer-events-none absolute text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500"
                style={{ left: label.left, top: label.top }}
              >
                {label.label}
              </span>
            ))}

            {venueEntries.map((entry) => {
              const meta = VENUE_LAYOUT.find((venue) => venue.name === entry.name) ?? {
                ...FALLBACK_META,
                name: entry.name,
              };
              const active = entry.name === selectedVenue;
              return (
                <button
                  key={entry.name}
                  onClick={() => setSelectedVenue(entry.name)}
                  className={clsx(
                    "absolute -translate-x-1/2 -translate-y-1/2 rounded-2xl border px-3 py-2 text-left shadow-lg transition-all",
                    active
                      ? "border-teal-300/60 bg-teal-300/18 text-white shadow-[0_18px_40px_rgba(45,212,191,0.16)]"
                      : "border-slate-700 bg-slate-950/90 text-slate-200 hover:border-slate-500 hover:bg-slate-900",
                  )}
                  style={{ left: meta.left, top: meta.top }}
                >
                  <div className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                    {meta.neighborhood}
                  </div>
                  <div className="mt-1 text-sm font-semibold">{entry.name}</div>
                  <div className="mt-1 text-xs text-slate-400">{entry.count} shows</div>
                </button>
              );
            })}
          </div>
        </section>

        <aside className="rounded-[32px] border border-slate-800 bg-slate-950/75 p-6 shadow-[0_24px_80px_rgba(2,6,23,0.24)]">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-sky-300">
            Current stop
          </p>
          <h3 className="mt-3 text-2xl font-semibold tracking-tight text-white">
            {selectedVenue || "Pick a venue"}
          </h3>
          <p className="mt-2 text-sm text-slate-400">{venueMeta.neighborhood}</p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
            <InfoCard label="Shows here" value={selectedEvents.length.toString()} />
            <InfoCard
              label="Categories"
              value={new Set(selectedEvents.map((event) => event.category)).size.toString()}
            />
          </div>

          <div className="mt-6 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Linked upcoming shows
            </p>
            <div className="space-y-3">
              {selectedEvents.slice(0, 4).map((event) =>
                event.ticket_url ? (
                  <a
                    key={event.id}
                    href={event.ticket_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block w-full rounded-2xl border border-slate-800 bg-slate-900/70 px-4 py-3 text-left transition-colors hover:border-slate-700"
                  >
                    <div className="text-sm font-semibold text-white">
                      {event.artists[0]?.name ?? event.venue}
                    </div>
                    <div className="mt-1 text-xs text-slate-400">
                      {new Date(event.date).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                      {" - "}
                      {compactModeLabel(event.driver_mode)}
                    </div>
                  </a>
                ) : (
                  <div
                    key={event.id}
                    className="block w-full rounded-2xl border border-slate-800 bg-slate-900/70 px-4 py-3 text-left"
                  >
                    <div className="text-sm font-semibold text-white">
                      {event.artists[0]?.name ?? event.venue}
                    </div>
                    <div className="mt-1 text-xs text-slate-400">
                      {new Date(event.date).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                      {" - "}
                      {compactModeLabel(event.driver_mode)}
                    </div>
                  </div>
                ),
              )}
            </div>
          </div>
        </aside>
      </div>

      {selectedEvents.length === 0 ? (
        <div className="rounded-[24px] border border-slate-800 bg-slate-950/70 p-8 text-center">
          <p className="text-base font-medium text-white">No shows at that venue right now.</p>
          <p className="mt-2 text-sm text-slate-400">Try another pin on the map.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {selectedEvents.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 px-4 py-3">
      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <p className="mt-2 text-sm font-semibold text-slate-100">{value}</p>
    </div>
  );
}
