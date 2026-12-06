"use client";

import { useMemo, useState } from "react";
import { Flame, Monitor, Smartphone, Tablet } from "lucide-react";
import { CoreAutocomplete } from "@/components/core/CoreAutocomplete";
import type { HeatmapPoint } from "@/lib/types";

interface Props {
  points: HeatmapPoint[];
  paths: string[];
  devices: string[];
  onPathChange: (path: string) => void;
  onDeviceChange: (device: string) => void;
  selectedPath: string;
  selectedDevice: string;
}

export function ClickHeatmap({
  points,
  paths,
  devices,
  onPathChange,
  onDeviceChange,
  selectedPath,
  selectedDevice,
}: Props) {
  const [hoveredPoint, setHoveredPoint] = useState<HeatmapPoint | null>(null);
  const [signalFilter, setSignalFilter] = useState<
    "all" | "regular" | "rage" | "dead"
  >("all");

  const filteredPoints = useMemo(() => {
    return points.filter((p) => {
      if (selectedPath && p.path !== selectedPath) return false;
      if (selectedDevice && p.deviceType !== selectedDevice) return false;
      if (signalFilter === "rage" && p.rageCount === 0) return false;
      if (signalFilter === "dead" && p.deadCount === 0) return false;
      if (signalFilter === "regular" && (p.rageCount > 0 || p.deadCount > 0)) {
        return false;
      }
      return true;
    });
  }, [points, selectedPath, selectedDevice, signalFilter]);

  const maxCount = useMemo(
    () => Math.max(...filteredPoints.map((p) => p.count), 1),
    [filteredPoints],
  );

  const totalClicks = useMemo(
    () => filteredPoints.reduce((s, p) => s + p.count, 0),
    [filteredPoints],
  );
  const totalRage = useMemo(
    () => filteredPoints.reduce((s, p) => s + p.rageCount, 0),
    [filteredPoints],
  );
  const totalDead = useMemo(
    () => filteredPoints.reduce((s, p) => s + p.deadCount, 0),
    [filteredPoints],
  );

  const topHotspots = useMemo(
    () => [...filteredPoints].sort((a, b) => b.count - a.count).slice(0, 6),
    [filteredPoints],
  );

  const isMobileViewport = selectedDevice.toLowerCase() === "mobile";
  const isTabletViewport = selectedDevice.toLowerCase() === "tablet";

  return (
    <div className="space-y-5">
      {/* Controls Bar */}
      <div className="pulse-card flex flex-wrap items-end justify-between gap-4 p-4">
        <div className="flex flex-wrap gap-4">
          <div className="w-full sm:w-72">
            <label
              htmlFor="heatmap-path-select"
              className="mb-1.5 block text-xs font-medium text-slate-400"
            >
              Page Path
            </label>
            <CoreAutocomplete
              inputId="heatmap-path-select"
              inputName="heatmapPath"
              ariaLabel="Select page path for heatmap"
              value={selectedPath || null}
              onChange={(_, newValue) => {
                if (newValue) {
                  onPathChange(newValue);
                }
              }}
              options={paths}
              disableClearable
              placeholder="Select page path"
            />
          </div>
          <div className="w-full sm:w-48">
            <label
              htmlFor="heatmap-device-select"
              className="mb-1.5 block text-xs font-medium text-slate-400"
            >
              Device Viewport
            </label>
            <CoreAutocomplete
              inputId="heatmap-device-select"
              inputName="heatmapDevice"
              ariaLabel="Select device type for heatmap"
              value={selectedDevice || null}
              onChange={(_, newValue) => onDeviceChange(newValue ?? "")}
              options={devices}
              placeholder="All devices"
            />
          </div>
        </div>

        <div
          role="group"
          aria-label="Filter click signal type"
          className="flex flex-wrap rounded-xl border border-slate-800 bg-slate-900/80 p-0.5 text-xs"
        >
          {(
            [
              { id: "all", label: `All (${totalClicks})` },
              { id: "regular", label: "Regular" },
              { id: "rage", label: `Rage (${totalRage})` },
              { id: "dead", label: `Dead (${totalDead})` },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              aria-pressed={signalFilter === opt.id}
              onClick={() => setSignalFilter(opt.id)}
              className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition ${
                signalFilter === opt.id
                  ? "bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-400/35"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Heatmap Stage + Top Hotspots Sidebar */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px]">
        <section className="pulse-card min-w-0 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-indigo-400" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-white">
                Click Density Map
              </h2>
              <span className="rounded-full border border-slate-800 bg-slate-900 px-2 py-0.5 text-[11px] tabular-nums text-slate-400">
                {filteredPoints.length} hotspots
              </span>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
                Regular
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]" />
                Rage
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
                Dead
              </span>
            </div>
          </div>

          {/* Browser Wireframe Shell */}
          <div
            className={`mx-auto overflow-hidden rounded-2xl border border-slate-800 bg-[#060911] shadow-2xl transition-all ${
              isMobileViewport
                ? "max-w-[340px]"
                : isTabletViewport
                  ? "max-w-[540px]"
                  : "w-full"
            }`}
          >
            {/* Browser Top Bar */}
            <div className="flex items-center justify-between border-b border-slate-800/80 bg-slate-900/90 px-3.5 py-2 text-[11px]">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500/60" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500/60" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/60" />
              </div>
              <div className="mx-3 min-w-0 flex-1 truncate rounded-md border border-slate-800 bg-slate-950/90 px-2.5 py-0.5 text-center font-mono text-[10px] text-slate-300">
                {selectedPath || "/"}
              </div>
              <div className="flex items-center gap-1 text-slate-400">
                {isMobileViewport ? (
                  <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                ) : isTabletViewport ? (
                  <Tablet className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </div>
            </div>

            {/* Viewport Surface (aspect-locked circular heat blobs) */}
            <div
              className={`relative w-full overflow-hidden bg-[#080d1a] ${
                isMobileViewport ? "aspect-[9/14]" : "aspect-[16/10]"
              }`}
              style={{
                backgroundImage:
                  "linear-gradient(to right, rgba(148,163,184,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.06) 1px, transparent 1px)",
                backgroundSize: "10% 10%",
              }}
            >
              {/* Subtle wireframe hints */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-3 h-7 rounded-lg border border-dashed border-slate-800/70 bg-slate-900/20"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-indigo-500/20"
              >
                <span className="ml-2 -translate-y-1/2 rounded bg-slate-950/90 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-slate-500">
                  50% Viewport
                </span>
              </div>

              {/* Circular Heat Blobs */}
              {filteredPoints.map((point, idx) => {
                const ratio = point.count / maxCount;
                const sizePx = Math.round(18 + ratio * 38);
                const isHovered = hoveredPoint === point;

                const rgb =
                  point.rageCount > 0
                    ? "244, 63, 94"
                    : point.deadCount > 0
                      ? "251, 191, 36"
                      : ratio > 0.65
                        ? "16, 185, 129"
                        : "34, 211, 238";

                return (
                  <button
                    key={`${point.xPct}-${point.yPct}-${point.deviceType}-${idx}`}
                    type="button"
                    aria-label={`${point.count} clicks at ${point.xPct.toFixed(0)}%, ${point.yPct.toFixed(0)}%${point.topText ? ` on ${point.topText}` : ""}`}
                    onMouseEnter={() => setHoveredPoint(point)}
                    onFocus={() => setHoveredPoint(point)}
                    onMouseLeave={() => setHoveredPoint(null)}
                    style={{
                      left: `${point.xPct}%`,
                      top: `${point.yPct}%`,
                      width: `${sizePx}px`,
                      height: `${sizePx}px`,
                      background: `radial-gradient(circle, rgba(${rgb}, 0.92) 0%, rgba(${rgb}, 0.45) 40%, rgba(${rgb}, 0) 72%)`,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-white ${
                      isHovered ? "z-20 scale-125" : "z-10 hover:scale-125"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/90 shadow"
                    />
                  </button>
                );
              })}

              {/* Hover Readout Card */}
              {hoveredPoint && (
                <div className="pointer-events-none absolute right-3 top-3 z-30 max-w-[240px] rounded-xl border border-slate-700/80 bg-[#0b1120]/95 p-3 text-xs shadow-2xl backdrop-blur-md">
                  <div className="flex items-center justify-between gap-3 font-semibold text-white">
                    <span>{hoveredPoint.count} clicks</span>
                    <span className="font-mono text-[10px] text-slate-400">
                      ({hoveredPoint.xPct.toFixed(0)}%, {hoveredPoint.yPct.toFixed(0)}%)
                    </span>
                  </div>
                  {hoveredPoint.rageCount > 0 && (
                    <div className="mt-1 text-rose-300">
                      {hoveredPoint.rageCount} rage clicks
                    </div>
                  )}
                  {hoveredPoint.deadCount > 0 && (
                    <div className="mt-0.5 text-amber-300">
                      {hoveredPoint.deadCount} dead clicks
                    </div>
                  )}
                  {hoveredPoint.topText && (
                    <div className="mt-1 truncate text-slate-300">
                      &quot;{hoveredPoint.topText}&quot;
                    </div>
                  )}
                  <code className="mt-1 block truncate font-mono text-[10px] text-purple-300">
                    {hoveredPoint.topSelector}
                  </code>
                </div>
              )}

              {filteredPoints.length === 0 && (
                <div className="flex h-full items-center justify-center p-6 text-center text-xs text-slate-500">
                  No click coordinates recorded for {selectedPath || "this page"}
                  {selectedDevice ? ` on ${selectedDevice}` : ""}.
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Top Hotspots Breakdown Sidebar */}
        <aside className="pulse-card min-w-0 overflow-hidden p-5">
          <h3 className="text-sm font-semibold text-white">
            Top Coordinate Clusters
          </h3>
          <p className="mt-0.5 truncate text-xs text-slate-400">
            Highest click density zones on {selectedPath}
          </p>

          {topHotspots.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-500">
              Select a route with click data to inspect clusters.
            </p>
          ) : (
            <ul className="mt-4 min-w-0 space-y-2.5">
              {topHotspots.map((pt, idx) => (
                <li key={`${pt.xPct}-${pt.yPct}-${idx}`} className="min-w-0">
                  <button
                    type="button"
                    onMouseEnter={() => setHoveredPoint(pt)}
                    onMouseLeave={() => setHoveredPoint(null)}
                    onFocus={() => setHoveredPoint(pt)}
                    onBlur={() => setHoveredPoint(null)}
                    onClick={() => setHoveredPoint(pt)}
                    className={`block w-full min-w-0 overflow-hidden rounded-xl border p-3 text-left text-xs transition ${
                      hoveredPoint === pt
                        ? "border-indigo-400/50 bg-indigo-500/15"
                        : "border-slate-800/80 bg-slate-900/50 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex min-w-0 items-center justify-between gap-2">
                      <span className="min-w-0 flex-1 truncate font-medium text-white">
                        {pt.topText && pt.topText !== "(no text)"
                          ? pt.topText
                          : `<${pt.topTag}>`}
                      </span>
                      <span className="shrink-0 font-bold tabular-nums text-indigo-300">
                        {pt.count}×
                      </span>
                    </div>
                    <code className="mt-1 block min-w-0 truncate font-mono text-[10px] text-slate-400">
                      {pt.topSelector}
                    </code>
                    <div className="mt-1.5 flex min-w-0 items-center justify-between gap-2 text-[10px] text-slate-500">
                      <span className="min-w-0 truncate">
                        Pos ({pt.xPct.toFixed(0)}%, {pt.yPct.toFixed(0)}%) •{" "}
                        {pt.deviceType}
                      </span>
                      <span className="flex shrink-0 gap-1.5">
                        {pt.rageCount > 0 && (
                          <span className="text-rose-400">
                            {pt.rageCount} rage
                          </span>
                        )}
                        {pt.deadCount > 0 && (
                          <span className="text-amber-400">
                            {pt.deadCount} dead
                          </span>
                        )}
                      </span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
