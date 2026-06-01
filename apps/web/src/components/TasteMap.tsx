"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { fetchTasteMap, type TasteMapData } from "@/lib/api";
import { compactModeLabel, splitModeLabel } from "@/lib/mode-labels";

const Plot = dynamic(() => import("react-plotly.js"), { ssr: false });

const MODE_COLORS = ["#38bdf8", "#34d399", "#f59e0b", "#f472b6", "#a78bfa"];

type ModeSummary = {
  modeId: string;
  label: string;
  anchors: string[];
  color: string;
  count: number;
  x: number;
  y: number;
};

export function TasteMap({
  accessToken,
  spotifyId,
}: {
  accessToken: string;
  spotifyId: string;
}) {
  const [data, setData] = useState<TasteMapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchTasteMap(accessToken, spotifyId)
      .then(setData)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [accessToken, spotifyId]);

  const modeSummaries = useMemo<ModeSummary[]>(() => {
    if (!data) {
      return [];
    }

    const modeIds = [...new Set(data.user_artists.map((artist) => artist.mode_id))].sort();
    return modeIds.map((modeId, index) => {
      const points = data.user_artists.filter((artist) => artist.mode_id === modeId);
      const label = points[0]?.mode_label ?? modeId;
      const { anchors } = splitModeLabel(label);
      return {
        modeId,
        label,
        anchors,
        color: MODE_COLORS[index % MODE_COLORS.length],
        count: points.length,
        x: average(points.map((point) => point.x)),
        y: average(points.map((point) => point.y)),
      };
    });
  }, [data]);

  if (loading) {
    return (
      <div className="flex h-80 items-center justify-center text-sm text-slate-500">
        Building taste map...
      </div>
    );
  }

  if (error || !data || data.user_artists.length === 0) {
    return (
      <div className="flex h-80 items-center justify-center text-sm text-slate-600">
        {error ? "Taste map unavailable" : "Sync your Spotify data to see your taste map."}
      </div>
    );
  }

  const userTraces = modeSummaries.map((mode) => {
    const points = data.user_artists.filter((artist) => artist.mode_id === mode.modeId);
    return {
      x: points.map((point) => point.x),
      y: points.map((point) => point.y),
      customdata: points.map((point) => [point.name, compactModeLabel(mode.label)]),
      type: "scatter" as const,
      mode: "markers" as const,
      showlegend: false,
      marker: {
        color: mode.color,
        size: 9,
        opacity: 0.8,
        line: { width: 0 },
      },
      hovertemplate:
        "<b>%{customdata[0]}</b><br>" +
        "<span style='color:#94a3b8'>%{customdata[1]}</span>" +
        "<extra></extra>",
    };
  });

  const labelTrace = {
    x: modeSummaries.map((mode) => mode.x),
    y: modeSummaries.map((mode) => mode.y),
    text: modeSummaries.map((mode) => compactModeLabel(mode.label)),
    type: "scatter" as const,
    mode: "text" as const,
    showlegend: false,
    textposition: "top center" as const,
    textfont: {
      color: "#e2e8f0",
      size: 12,
      family: "inherit",
    },
    hoverinfo: "skip" as const,
  };

  const eventTrace = {
    x: data.event_artists.map((point) => point.x),
    y: data.event_artists.map((point) => point.y),
    customdata: data.event_artists.map((point) => [
      point.name,
      point.venue,
      point.date.slice(0, 10),
    ]),
    type: "scatter" as const,
    mode: "markers" as const,
    showlegend: false,
    marker: {
      color: "#f8fafc",
      size: 10,
      symbol: "diamond",
      opacity: 0.9,
      line: { width: 1, color: "rgba(15,23,42,0.6)" },
    },
    hovertemplate:
      "<b>%{customdata[0]}</b><br>" +
      "%{customdata[1]}<br>" +
      "<span style='color:#94a3b8'>%{customdata[2]}</span>" +
      "<extra></extra>",
  };

  const layout = {
    paper_bgcolor: "transparent",
    plot_bgcolor: "transparent",
    font: { color: "#64748b", size: 11, family: "inherit" },
    xaxis: { showgrid: false, zeroline: false, showticklabels: false, showline: false },
    yaxis: { showgrid: false, zeroline: false, showticklabels: false, showline: false },
    margin: { t: 20, b: 20, l: 20, r: 20 },
    hovermode: "closest" as const,
    hoverlabel: {
      bgcolor: "#1e293b",
      bordercolor: "#334155",
      font: { color: "#e2e8f0", size: 12 },
    },
    autosize: true,
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[28px] border border-slate-800 bg-slate-950/70 p-6 shadow-[0_24px_80px_rgba(2,6,23,0.28)]">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-fuchsia-300">
            Taste map
          </p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white">
            See the artist groups shaping your recommendations.
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400">
            Colored dots are your own top artists. White diamonds are upcoming headliners. The closer
            a headliner sits to one of your artist groups, the more likely it is to feel like an easy
            yes.
          </p>
        </div>

        <div className="rounded-[28px] border border-slate-800 bg-slate-950/75 p-6 shadow-[0_24px_80px_rgba(2,6,23,0.24)]">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">
            Quick read
          </p>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Each label is anchored to artists already in your listening history, so the map reads
            like familiar reference points instead of an internal scoring term.
          </p>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {modeSummaries.map((mode) => (
          <div
            key={mode.modeId}
            className="rounded-[24px] border border-slate-800 bg-slate-950/70 p-5 shadow-[0_24px_80px_rgba(2,6,23,0.22)]"
          >
            <div className="flex items-center gap-3">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: mode.color }} />
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Anchor artists
              </p>
            </div>
            <p className="mt-3 text-lg font-semibold tracking-tight text-white">
              {mode.anchors.length > 0 ? mode.anchors.join(" / ") : mode.label}
            </p>
            <p className="mt-2 text-sm text-slate-400">
              {mode.count} of your top artists cluster here.
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-[32px] border border-slate-800 bg-slate-950/70 p-3 shadow-[0_24px_80px_rgba(2,6,23,0.28)]">
        <Plot
          data={[...userTraces, eventTrace, labelTrace]}
          layout={layout}
          style={{ width: "100%", height: "460px" }}
          config={{ responsive: true, displayModeBar: false }}
          useResizeHandler
        />
      </div>
    </div>
  );
}

function average(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
