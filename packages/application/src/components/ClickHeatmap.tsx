"use client";

import { useState } from "lucide-react";

interface HeatmapPoint {
  xPct: number;
  yPct: number;
  count: number;
  rageCount: number;
  deadCount: number;
  topText: string;
  topSelector: string;
}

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

  const maxCount = Math.max(...points.map((p) => p.count), 1);

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-400">
            Page Path
          </label>
          <select
            value={selectedPath}
            onChange={(e) => onPathChange(e.target.value)}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-200"
          >
            {paths.map((path) => (
              <option key={path} value={path}>
                {path}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-400">
            Device Type
          </label>
          <select
            value={selectedDevice}
            onChange={(e) => onDeviceChange(e.target.value)}
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-200"
          >
            <option value="">All Devices</option>
            {devices.map((device) => (
              <option key={device} value={device}>
                {device}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Heatmap Canvas */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-zinc-200">
            Click Density Map
          </h3>
          <div className="flex items-center gap-4 text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-blue-500" />
              Regular
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-red-500" />
              Rage Click
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-yellow-500" />
              Dead Click
            </div>
          </div>
        </div>

        <div className="relative aspect-video overflow-hidden rounded-lg bg-zinc-800/50">
          {/* Coordinate System (0-100%) */}
          <svg
            className="absolute inset-0 h-full w-full"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            {/* Grid Lines */}
            <defs>
              <pattern
                id="grid"
                width="10"
                height="10"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 10 0 L 0 0 0 10"
                  fill="none"
                  stroke="#27272a"
                  strokeWidth="0.1"
                />
              </pattern>
            </defs>
            <rect width="100" height="100" fill="url(#grid)" />

            {/* Click Points */}
            {points.map((point, idx) => {
              const opacity = 0.3 + (point.count / maxCount) * 0.7;
              const radius = 0.5 + (point.count / maxCount) * 1.5;

              let color = "#3b82f6"; // blue
              if (point.rageCount > 0) color = "#ef4444"; // red
              else if (point.deadCount > 0) color = "#eab308"; // yellow

              return (
                <circle
                  key={idx}
                  cx={point.xPct}
                  cy={point.yPct}
                  r={radius}
                  fill={color}
                  opacity={opacity}
                  className="cursor-pointer transition-all hover:opacity-100"
                  onMouseEnter={() => setHoveredPoint(point)}
                  onMouseLeave={() => setHoveredPoint(null)}
                />
              );
            })}
          </svg>

          {/* Tooltip */}
          {hoveredPoint && (
            <div className="absolute left-1/2 top-4 z-10 -translate-x-1/2 rounded-lg border border-zinc-700 bg-zinc-900 p-3 shadow-lg">
              <div className="space-y-1 text-xs">
                <div className="font-semibold text-white">
                  {hoveredPoint.count} clicks
                </div>
                {hoveredPoint.rageCount > 0 && (
                  <div className="text-red-400">
                    {hoveredPoint.rageCount} rage clicks
                  </div>
                )}
                {hoveredPoint.deadCount > 0 && (
                  <div className="text-yellow-400">
                    {hoveredPoint.deadCount} dead clicks
                  </div>
                )}
                {hoveredPoint.topText && (
                  <div className="text-zinc-400">
                    &quot;{hoveredPoint.topText}&quot;
                  </div>
                )}
                <code className="block text-purple-300">
                  {hoveredPoint.topSelector}
                </code>
                <div className="text-zinc-500">
                  Position: ({hoveredPoint.xPct.toFixed(1)}%,{" "}
                  {hoveredPoint.yPct.toFixed(1)}%)
                </div>
              </div>
            </div>
          )}
        </div>

        {points.length === 0 && (
          <div className="py-12 text-center text-sm text-zinc-500">
            No click data for this page
          </div>
        )}
      </div>
    </div>
  );
}
