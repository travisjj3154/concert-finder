"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import * as Tabs from "@radix-ui/react-tabs";
import { clsx } from "clsx";
import { EventCard } from "./EventCard";
import { TasteMap } from "./TasteMap";
import { VenueMap } from "./VenueMap";
import { fetchEvents, syncUser, type ScoredEvent } from "@/lib/api";

type Status = "loading" | "needs-sync" | "error" | "ready";

const EVENT_TABS = [
  { value: "all", label: "All picks" },
  { value: "safe_bet", label: "Safe bets" },
  { value: "stretch_pick", label: "Stretch picks" },
] as const;

const DISCOVERY_TABS = [
  { value: "venues", label: "Venue map" },
  { value: "taste_map", label: "Taste map" },
] as const;

type EventTabValue = typeof EVENT_TABS[number]["value"];

const ALL_TABS = [...EVENT_TABS, ...DISCOVERY_TABS] as const;

function partition(events: ScoredEvent[]): Record<EventTabValue, ScoredEvent[]> {
  return {
    all: events,
    safe_bet: events.filter((event) => event.category === "safe_bet"),
    stretch_pick: events.filter((event) => event.category === "stretch_pick"),
  };
}

export function EventFeed({
  accessToken,
  spotifyId,
}: {
  accessToken: string;
  spotifyId: string;
}) {
  const [events, setEvents] = useState<ScoredEvent[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const router = useRouter();

  const load = useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      const data = await fetchEvents(accessToken, spotifyId);
      setEvents(data);
      setStatus("ready");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("401")) {
        router.push("/signin");
        return;
      }
      if (msg.includes("404")) {
        setStatus("needs-sync");
      } else {
        setError(msg);
        setStatus("error");
      }
    }
  }, [accessToken, router, spotifyId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSync() {
    setSyncing(true);
    try {
      await syncUser(accessToken);
      await load();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Sync failed";
      if (msg.includes("401")) {
        router.push("/signin");
        return;
      }
      setError(msg);
      setStatus("error");
    } finally {
      setSyncing(false);
    }
  }

  if (status === "loading") return <EventFeedSkeleton />;

  if (status === "needs-sync") {
    return (
      <div className="rounded-[28px] border border-slate-800 bg-slate-950/80 p-10 text-center shadow-[0_24px_80px_rgba(2,6,23,0.28)]">
        <p className="text-base text-slate-300">
          Sync your Spotify listening history to unlock a clearer concert list, a venue map, and a
          friendlier taste-map view.
        </p>
        <button
          onClick={handleSync}
          disabled={syncing}
          className="mt-5 rounded-full border border-emerald-400/40 bg-emerald-400/12 px-6 py-2 text-sm font-semibold uppercase tracking-[0.16em] text-emerald-100 transition-colors hover:bg-emerald-400/18 disabled:opacity-50"
        >
          {syncing ? "Syncing..." : "Sync Spotify"}
        </button>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="rounded-[28px] border border-rose-900/70 bg-rose-950/30 p-6 text-center shadow-[0_24px_80px_rgba(2,6,23,0.2)]">
        <p className="text-sm text-rose-300">Failed to load events: {error}</p>
        <button
          onClick={load}
          className="mt-3 text-xs text-slate-500 underline transition-colors hover:text-slate-300"
        >
          Try again
        </button>
      </div>
    );
  }

  const tabs = partition(events);
  const venueCount = new Set(events.map((event) => event.venue)).size;

  return (
    <div className="space-y-6">
      <section className="grid gap-4 xl:grid-cols-[1.4fr_0.8fr_0.8fr_0.9fr]">
        <OverviewCard
          eyebrow="Big T.R.A.V. draft"
          title="A clearer way to understand why certain shows fit your taste."
          body="This pass keeps the ranked concert list intact, adds a venue map for room-first discovery, and makes the Taste Map easier to read with artist-based labels."
        />
        <MetricCard label="Recommended shows" value={events.length.toString()} />
        <MetricCard label="Safe bets" value={tabs.safe_bet.length.toString()} />
        <MetricCard label="Stretch picks" value={tabs.stretch_pick.length.toString()} />
        <MetricCard label="Venues on map" value={venueCount.toString()} />
      </section>

      <Tabs.Root defaultValue="all" className="space-y-6">
        <div className="rounded-[28px] border border-slate-800 bg-slate-950/75 p-4 shadow-[0_24px_80px_rgba(2,6,23,0.24)]">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <Tabs.List className="flex flex-wrap gap-2">
              {ALL_TABS.map(({ value, label }) => {
                const count =
                  value === "all"
                    ? tabs.all.length
                    : value === "safe_bet"
                      ? tabs.safe_bet.length
                      : value === "stretch_pick"
                        ? tabs.stretch_pick.length
                        : value === "venues"
                          ? venueCount
                          : null;

                return (
                  <Tabs.Trigger
                    key={value}
                    value={value}
                    className={clsx(
                      "rounded-full border px-3 py-2 text-sm font-medium transition-colors",
                      "border-slate-800 bg-slate-950/80 text-slate-400 hover:border-slate-700 hover:text-white",
                      "data-[state=active]:border-sky-300/40 data-[state=active]:bg-sky-300/10 data-[state=active]:text-sky-100",
                    )}
                  >
                    {label}
                    {count != null && <span className="ml-2 text-xs text-slate-500">{count}</span>}
                  </Tabs.Trigger>
                );
              })}
            </Tabs.List>

            <button
              onClick={handleSync}
              disabled={syncing}
              className="rounded-full border border-slate-700 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-300 transition-colors hover:border-slate-500 hover:text-white disabled:opacity-40"
            >
              {syncing ? "Syncing..." : "Re-sync Spotify"}
            </button>
          </div>
        </div>

        {EVENT_TABS.map(({ value, label }) => (
          <Tabs.Content key={value} value={value} className="space-y-3 outline-none">
            {tabs[value].length === 0 ? (
              <EmptyState
                title={`No ${value === "all" ? "" : label.toLowerCase() + " "}shows right now.`}
                body="Try another tab or re-sync if your listening profile changed recently."
              />
            ) : (
              tabs[value].map((event) => <EventCard key={event.id} event={event} />)
            )}
          </Tabs.Content>
        ))}

        <Tabs.Content value="venues" className="outline-none">
          <VenueMap events={events} />
        </Tabs.Content>

        <Tabs.Content value="taste_map" className="outline-none">
          <TasteMap accessToken={accessToken} spotifyId={spotifyId} />
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}

function OverviewCard({
  eyebrow,
  title,
  body,
}: {
  eyebrow: string;
  title: string;
  body: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-[30px] border border-slate-800 bg-slate-950/85 p-6 shadow-[0_24px_80px_rgba(2,6,23,0.28)]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.16),transparent_36%),radial-gradient(circle_at_bottom_right,rgba(59,130,246,0.18),transparent_42%)]" />
      <div className="relative space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300">
          {eyebrow}
        </p>
        <h2 className="max-w-2xl text-2xl font-semibold tracking-tight text-white">{title}</h2>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-400">{body}</p>
      </div>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[24px] border border-slate-800 bg-slate-950/75 p-5 shadow-[0_24px_80px_rgba(2,6,23,0.2)]">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <p className="mt-3 text-lg font-semibold leading-snug text-white">{value}</p>
    </div>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-[24px] border border-slate-800 bg-slate-950/70 p-10 text-center">
      <p className="text-base font-medium text-white">{title}</p>
      <p className="mt-2 text-sm text-slate-400">{body}</p>
    </div>
  );
}

function EventFeedSkeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="grid gap-4 xl:grid-cols-[1.4fr_0.8fr_0.8fr_0.9fr]">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-28 rounded-[28px] border border-slate-800 bg-slate-900/70"
          />
        ))}
      </div>
      <div className="rounded-[28px] border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex flex-wrap gap-2">
          {["All picks", "Safe bets", "Stretch picks", "Venue map", "Taste map"].map((label) => (
            <div key={label} className="h-10 w-28 rounded-full bg-slate-800" />
          ))}
        </div>
      </div>
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="h-56 rounded-[24px] border border-slate-800 bg-slate-900/70" />
      ))}
    </div>
  );
}
