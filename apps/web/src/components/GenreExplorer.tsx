"use client";

import { useEffect, useMemo, useState } from "react";
import { clsx } from "clsx";
import type { ScoredEvent } from "@/lib/api";
import { EventCard } from "./EventCard";

const ALL_TAGS = "All vibes";

export function GenreExplorer({ events }: { events: ScoredEvent[] }) {
  const tagEntries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const event of events) {
      for (const tag of event.style_tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }

    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([tag, count]) => ({ tag, count }));
  }, [events]);

  const [selectedTag, setSelectedTag] = useState<string>(ALL_TAGS);

  useEffect(() => {
    if (selectedTag === ALL_TAGS) {
      return;
    }
    if (!tagEntries.some((entry) => entry.tag === selectedTag)) {
      setSelectedTag(ALL_TAGS);
    }
  }, [selectedTag, tagEntries]);

  const filteredEvents = selectedTag === ALL_TAGS
    ? events
    : events.filter((event) => event.style_tags.includes(selectedTag));

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-slate-800 bg-slate-950/70 p-6 shadow-[0_24px_80px_rgba(2,6,23,0.28)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300">
              Genre + vibe filter
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              Flip the list by sound instead of only score.
            </h2>
            <p className="text-sm leading-relaxed text-slate-400">
              When artist genre metadata is available, these filters use it directly. If the catalog
              is still sparse, they gracefully fall back to the lane driving the recommendation so the
              tab still stays useful.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <MetricCard label="Available filters" value={tagEntries.length.toString()} />
            <MetricCard label="Matching shows" value={filteredEvents.length.toString()} />
            <MetricCard
              label="Current filter"
              value={selectedTag === ALL_TAGS ? "Everything" : selectedTag}
            />
          </div>
        </div>
      </section>

      {tagEntries.length === 0 ? (
        <EmptyMessage
          title="Genre filters will show up once artist metadata is enriched."
          body="You can still browse by score, venue, and taste lane right now."
        />
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {[{ tag: ALL_TAGS, count: events.length }, ...tagEntries].map(({ tag, count }) => {
              const active = tag === selectedTag;
              return (
                <button
                  key={tag}
                  onClick={() => setSelectedTag(tag)}
                  className={clsx(
                    "rounded-full border px-3 py-1.5 text-sm transition-colors",
                    active
                      ? "border-amber-300/50 bg-amber-300/15 text-amber-100"
                      : "border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700 hover:text-white",
                  )}
                >
                  {tag}
                  <span className="ml-2 text-xs text-slate-500">{count}</span>
                </button>
              );
            })}
          </div>

          {filteredEvents.length === 0 ? (
            <EmptyMessage
              title="No shows match that filter yet."
              body="Try another tag or switch back to the full list."
            />
          ) : (
            <div className="space-y-3">
              {filteredEvents.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 px-4 py-3">
      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <p className="mt-2 text-sm font-semibold text-slate-100">{value}</p>
    </div>
  );
}

function EmptyMessage({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-[24px] border border-slate-800 bg-slate-950/70 p-8 text-center">
      <p className="text-base font-medium text-white">{title}</p>
      <p className="mt-2 text-sm text-slate-400">{body}</p>
    </div>
  );
}
