"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { HeatmapPoint } from "@/lib/types";
import {
  CoreAutocomplete,
  CoreBox,
  CoreChip,
  CoreEmptyState,
  CoreIcon,
  CorePaper,
  CoreSectionCard,
  CoreStack,
  CoreTabs,
  CoreText,
  type CoreTabOption,
} from "@/components/core";

interface Props {
  points: HeatmapPoint[];
  paths: string[];
  devices: string[];
  onPathChange: (path: string) => void;
  onDeviceChange: (device: string) => void;
  selectedPath: string;
  selectedDevice: string;
}

type SignalFilter = "all" | "regular" | "rage" | "dead";

interface DotCellData {
  col: number;
  row: number;
  count: number;
  rageCount: number;
  deadCount: number;
  primaryPoint: HeatmapPoint;
  points: HeatmapPoint[];
}

interface DotPalette {
  solid: string;
  ring: string;
  halo: string;
}

const TARGET_CELL_PITCH_PX = 24;

function getDefaultGridDimensions(
  isMobile: boolean,
  isTablet: boolean,
): { cols: number; rows: number } {
  if (isMobile) return { cols: 14, rows: 22 };
  if (isTablet) return { cols: 22, rows: 14 };
  return { cols: 28, rows: 18 };
}

function getSignalPalette(
  rageCount: number,
  deadCount: number,
  ratio: number,
): DotPalette {
  if (rageCount > 0) {
    return {
      solid: "#ef4444",
      ring: "rgba(239, 68, 68, 0.24)",
      halo: "rgba(239, 68, 68, 0.32)",
    };
  }
  if (deadCount > 0) {
    return {
      solid: "#f59e0b",
      ring: "rgba(245, 158, 11, 0.24)",
      halo: "rgba(245, 158, 11, 0.32)",
    };
  }
  if (ratio > 0.65) {
    return {
      solid: "#22c55e",
      ring: "rgba(34, 197, 94, 0.24)",
      halo: "rgba(34, 197, 94, 0.3)",
    };
  }
  return {
    solid: "#3b82f6",
    ring: "rgba(59, 130, 246, 0.24)",
    halo: "rgba(59, 130, 246, 0.28)",
  };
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
  const [signalFilter, setSignalFilter] = useState<SignalFilter>("all");
  const canvasRef = useRef<HTMLDivElement>(null);

  const isMobileViewport = selectedDevice.toLowerCase() === "mobile";
  const isTabletViewport = selectedDevice.toLowerCase() === "tablet";

  const defaultDimensions = useMemo(
    () => getDefaultGridDimensions(isMobileViewport, isTabletViewport),
    [isMobileViewport, isTabletViewport],
  );
  const [measuredGrid, setMeasuredGrid] = useState<{
    cols: number;
    rows: number;
  } | null>(null);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;

    const updateSize = (width: number, height: number) => {
      if (width <= 0 || height <= 0) return;
      const nextCols = Math.max(
        10,
        Math.min(40, Math.floor(width / TARGET_CELL_PITCH_PX)),
      );
      const nextRows = Math.max(
        10,
        Math.min(28, Math.floor(height / TARGET_CELL_PITCH_PX)),
      );
      setMeasuredGrid((prev) =>
        prev && prev.cols === nextCols && prev.rows === nextRows
          ? prev
          : { cols: nextCols, rows: nextRows },
      );
    };

    const rect = el.getBoundingClientRect();
    updateSize(rect.width, rect.height);

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        updateSize(entry.contentRect.width, entry.contentRect.height);
      }
    });
    observer.observe(el);

    return () => observer.disconnect();
  }, [selectedDevice]);

  const cols = measuredGrid?.cols ?? defaultDimensions.cols;
  const rows = measuredGrid?.rows ?? defaultDimensions.rows;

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

  const signalTabOptions: readonly CoreTabOption<SignalFilter>[] = useMemo(
    () => [
      { value: "all", label: `All (${totalClicks})` },
      { value: "regular", label: "Regular" },
      { value: "rage", label: `Rage (${totalRage})` },
      { value: "dead", label: `Dead (${totalDead})` },
    ],
    [totalClicks, totalRage, totalDead],
  );

  const { cellMap, maxCellCount, neighborColorMap } = useMemo(() => {
    const map = new Map<string, DotCellData>();
    for (const pt of filteredPoints) {
      const col = Math.min(
        cols - 1,
        Math.max(0, Math.floor((pt.xPct / 100) * cols)),
      );
      const row = Math.min(
        rows - 1,
        Math.max(0, Math.floor((pt.yPct / 100) * rows)),
      );
      const key = `${col}:${row}`;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          col,
          row,
          count: pt.count,
          rageCount: pt.rageCount,
          deadCount: pt.deadCount,
          primaryPoint: pt,
          points: [pt],
        });
      } else {
        existing.count += pt.count;
        existing.rageCount += pt.rageCount;
        existing.deadCount += pt.deadCount;
        existing.points.push(pt);
        if (pt.count > existing.primaryPoint.count) {
          existing.primaryPoint = pt;
        }
      }
    }

    let maxCount = 1;
    for (const cell of map.values()) {
      if (cell.count > maxCount) maxCount = cell.count;
    }

    const neighbors = new Map<string, string>();
    for (const cell of map.values()) {
      const ratio = cell.count / maxCount;
      if (ratio < 0.35) continue;
      const palette = getSignalPalette(cell.rageCount, cell.deadCount, ratio);
      const offsets = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ] as const;
      for (const [dx, dy] of offsets) {
        const nx = cell.col + dx;
        const ny = cell.row + dy;
        if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
        const nKey = `${nx}:${ny}`;
        if (!map.has(nKey) && !neighbors.has(nKey)) {
          neighbors.set(nKey, palette.halo);
        }
      }
    }

    return {
      cellMap: map,
      maxCellCount: maxCount,
      neighborColorMap: neighbors,
    };
  }, [filteredPoints, cols, rows]);

  const topHotspots = useMemo(
    () => [...filteredPoints].sort((a, b) => b.count - a.count).slice(0, 6),
    [filteredPoints],
  );

  const totalGridDots = cols * rows;
  const readoutOnLeft = Boolean(
    hoveredPoint && hoveredPoint.xPct > 55 && hoveredPoint.yPct < 45,
  );

  return (
    <CoreStack spacing={3}>
      {/* Controls Bar */}
      <CoreSectionCard padding={2}>
        <CoreStack
          direction={{ xs: "column", md: "row" }}
          spacing={2}
          alignItems={{ xs: "stretch", md: "flex-end" }}
          justifyContent="space-between"
        >
          <CoreStack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            sx={{ flex: 1, minWidth: 0 }}
          >
            <CoreBox sx={{ width: { xs: "100%", sm: 280 }, minWidth: 0 }}>
              <CoreText
                component="label"
                htmlFor="heatmap-path-select"
                variant="caption"
                tone="secondary"
                sx={{ display: "block", mb: 0.75, fontWeight: 500 }}
              >
                Page Path
              </CoreText>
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
            </CoreBox>

            <CoreBox sx={{ width: { xs: "100%", sm: 200 }, minWidth: 0 }}>
              <CoreText
                component="label"
                htmlFor="heatmap-device-select"
                variant="caption"
                tone="secondary"
                sx={{ display: "block", mb: 0.75, fontWeight: 500 }}
              >
                Device Viewport
              </CoreText>
              <CoreAutocomplete
                inputId="heatmap-device-select"
                inputName="heatmapDevice"
                ariaLabel="Select device type for heatmap"
                value={selectedDevice || null}
                onChange={(_, newValue) => onDeviceChange(newValue ?? "")}
                options={devices}
                placeholder="All devices"
              />
            </CoreBox>
          </CoreStack>

          <CoreTabs
            variant="pill"
            size="small"
            value={signalFilter}
            onChange={setSignalFilter}
            ariaLabel="Filter click signal type"
            options={signalTabOptions}
          />
        </CoreStack>
      </CoreSectionCard>

      {/* Heatmap Stage + Top Coordinate Clusters */}
      <CoreBox
        sx={{
          display: "grid",
          gap: 2.5,
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            lg: "minmax(0, 1fr) 360px",
            xl: "minmax(0, 1fr) 400px",
          },
          alignItems: "start",
        }}
      >
        <CoreSectionCard
          title="Click Density Map"
          subtitle={`${cols} × ${rows} spatial dot grid (${totalGridDots.toLocaleString()} points) for ${selectedPath || "/"}`}
          action={
            <CoreStack
              direction="row"
              spacing={1.5}
              alignItems="center"
              sx={{ flexWrap: "wrap" }}
            >
              <CoreStack
                direction="row"
                spacing={1.5}
                alignItems="center"
                sx={{ flexWrap: "wrap" }}
              >
                <CoreStack direction="row" spacing={0.75} alignItems="center">
                  <CoreBox
                    aria-hidden="true"
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      bgcolor: "#3b82f6",
                    }}
                  />
                  <CoreText variant="caption" tone="secondary">
                    Regular
                  </CoreText>
                </CoreStack>
                <CoreStack direction="row" spacing={0.75} alignItems="center">
                  <CoreBox
                    aria-hidden="true"
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      bgcolor: "#22c55e",
                    }}
                  />
                  <CoreText variant="caption" tone="secondary">
                    High
                  </CoreText>
                </CoreStack>
                <CoreStack direction="row" spacing={0.75} alignItems="center">
                  <CoreBox
                    aria-hidden="true"
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      bgcolor: "#ef4444",
                    }}
                  />
                  <CoreText variant="caption" tone="secondary">
                    Rage
                  </CoreText>
                </CoreStack>
                <CoreStack direction="row" spacing={0.75} alignItems="center">
                  <CoreBox
                    aria-hidden="true"
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      bgcolor: "#f59e0b",
                    }}
                  />
                  <CoreText variant="caption" tone="secondary">
                    Dead
                  </CoreText>
                </CoreStack>
              </CoreStack>

              <CoreChip
                variant="outlined"
                label={`${filteredPoints.length} hotspots`}
              />
            </CoreStack>
          }
          sx={{ minWidth: 0 }}
        >
          {/* Browser Wireframe Shell */}
          <CoreBox
            sx={{
              mx: "auto",
              width: "100%",
              maxWidth: isMobileViewport
                ? 360
                : isTabletViewport
                  ? 560
                  : "100%",
              borderRadius: "8px",
              border: "1px solid",
              borderColor: "divider",
              bgcolor: "background.default",
              overflow: "hidden",
            }}
          >
            {/* Browser Top Bar */}
            <CoreStack
              direction="row"
              spacing={1.5}
              alignItems="center"
              justifyContent="space-between"
              sx={{
                px: 1.75,
                py: 1,
                borderBottom: "1px solid",
                borderColor: "divider",
                bgcolor: "#0f0f12",
              }}
            >
              <CoreStack direction="row" spacing={0.75} alignItems="center">
                <CoreBox
                  aria-hidden="true"
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    bgcolor: "rgba(255, 255, 255, 0.18)",
                  }}
                />
                <CoreBox
                  aria-hidden="true"
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    bgcolor: "rgba(255, 255, 255, 0.18)",
                  }}
                />
                <CoreBox
                  aria-hidden="true"
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    bgcolor: "rgba(255, 255, 255, 0.18)",
                  }}
                />
              </CoreStack>

              <CoreBox
                sx={{
                  flex: 1,
                  minWidth: 0,
                  px: 1.5,
                  py: 0.35,
                  borderRadius: "4px",
                  border: "1px solid",
                  borderColor: "divider",
                  bgcolor: "background.default",
                  textAlign: "center",
                }}
              >
                <CoreText
                  variant="caption"
                  mono
                  truncate
                  sx={{ display: "block", fontSize: "0.7rem" }}
                >
                  {selectedPath || "/"}
                </CoreText>
              </CoreBox>

              <CoreBox
                sx={{
                  color: "text.secondary",
                  display: "inline-flex",
                  alignItems: "center",
                  flexShrink: 0,
                }}
              >
                <CoreIcon
                  name={
                    isMobileViewport
                      ? "smartphone"
                      : isTabletViewport
                        ? "tablet"
                        : "laptop"
                  }
                  size={15}
                />
              </CoreBox>
            </CoreStack>

            {/* Full Dot-Matrix Viewport Surface */}
            <CoreBox
              ref={canvasRef}
              sx={{
                position: "relative",
                width: "100%",
                aspectRatio: isMobileViewport ? "9 / 14" : "16 / 10",
                bgcolor: "#050507",
                p: 1.25,
                overflow: "hidden",
              }}
            >
              {/* Uniform 50% Fold Line */}
              <CoreBox
                aria-hidden="true"
                sx={{
                  pointerEvents: "none",
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: "50%",
                  borderTop: "1px dashed rgba(255, 255, 255, 0.12)",
                  zIndex: 1,
                }}
              >
                <CoreText
                  component="span"
                  variant="caption"
                  tone="secondary"
                  sx={{
                    position: "absolute",
                    left: 10,
                    top: -10,
                    px: 0.75,
                    py: 0.1,
                    borderRadius: "4px",
                    bgcolor: "#050507",
                    fontSize: "0.625rem",
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                  }}
                >
                  50% Fold
                </CoreText>
              </CoreBox>

              {/* Full Grid of Evenly Spaced Dots */}
              <CoreBox
                sx={{
                  position: "relative",
                  zIndex: 2,
                  width: "100%",
                  height: "100%",
                  display: "grid",
                  gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
                  placeItems: "center",
                }}
              >
                {Array.from({ length: totalGridDots }, (_, index) => {
                  const col = index % cols;
                  const row = Math.floor(index / cols);
                  const key = `${col}:${row}`;
                  const cell = cellMap.get(key);

                  if (!cell) {
                    const neighborHalo = neighborColorMap.get(key);
                    return (
                      <CoreBox
                        key={key}
                        aria-hidden="true"
                        sx={{
                          width: neighborHalo ? 5 : 3.5,
                          height: neighborHalo ? 5 : 3.5,
                          borderRadius: "50%",
                          bgcolor:
                            neighborHalo ?? "rgba(255, 255, 255, 0.12)",
                          transition: "background-color 150ms ease",
                        }}
                      />
                    );
                  }

                  const ratio = cell.count / maxCellCount;
                  const dotSize = Math.round(7 + ratio * 7);
                  const palette = getSignalPalette(
                    cell.rageCount,
                    cell.deadCount,
                    ratio,
                  );
                  const isActive = Boolean(
                    hoveredPoint &&
                      cell.points.some((pt) => pt === hoveredPoint),
                  );
                  const labelText =
                    cell.primaryPoint.topText &&
                    cell.primaryPoint.topText !== "(no text)"
                      ? ` on ${cell.primaryPoint.topText}`
                      : "";

                  return (
                    <CoreBox
                      key={key}
                      component="button"
                      type="button"
                      aria-label={`${cell.count} clicks at ${cell.primaryPoint.xPct.toFixed(0)}%, ${cell.primaryPoint.yPct.toFixed(0)}%${labelText}`}
                      onMouseEnter={() => setHoveredPoint(cell.primaryPoint)}
                      onFocus={() => setHoveredPoint(cell.primaryPoint)}
                      onMouseLeave={() => setHoveredPoint(null)}
                      onBlur={() => setHoveredPoint(null)}
                      onClick={() => setHoveredPoint(cell.primaryPoint)}
                      sx={{
                        width: "100%",
                        height: "100%",
                        minWidth: 16,
                        minHeight: 16,
                        p: 0,
                        border: 0,
                        bgcolor: "transparent",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        position: "relative",
                        zIndex: isActive ? 4 : 2,
                        "&:focus-visible": {
                          outline: "2px solid #60a5fa",
                          outlineOffset: "-2px",
                          borderRadius: "4px",
                        },
                      }}
                    >
                      <CoreBox
                        component="span"
                        aria-hidden="true"
                        sx={{
                          width: dotSize,
                          height: dotSize,
                          borderRadius: "50%",
                          bgcolor: palette.solid,
                          boxShadow: isActive
                            ? `0 0 0 2px #ffffff, 0 0 0 5px ${palette.ring}`
                            : `0 0 0 3px ${palette.ring}`,
                          transform: isActive ? "scale(1.2)" : "scale(1)",
                          transition:
                            "transform 150ms ease, box-shadow 150ms ease",
                        }}
                      />
                    </CoreBox>
                  );
                })}
              </CoreBox>

              {/* Hover / Focus Readout Card */}
              {hoveredPoint ? (
                <CorePaper
                  variant="outlined"
                  sx={{
                    pointerEvents: "none",
                    position: "absolute",
                    top: 12,
                    ...(readoutOnLeft ? { left: 12 } : { right: 12 }),
                    zIndex: 10,
                    maxWidth: 260,
                    p: 1.5,
                    bgcolor: "rgba(8, 8, 10, 0.94)",
                    borderColor: "rgba(255, 255, 255, 0.18)",
                  }}
                >
                  <CoreStack
                    direction="row"
                    spacing={1.5}
                    alignItems="center"
                    justifyContent="space-between"
                  >
                    <CoreText variant="body2" sx={{ fontWeight: 600 }}>
                      {hoveredPoint.count} clicks
                    </CoreText>
                    <CoreText
                      variant="caption"
                      tone="secondary"
                      mono
                      sx={{ fontSize: "0.6875rem" }}
                    >
                      ({hoveredPoint.xPct.toFixed(0)}%,{" "}
                      {hoveredPoint.yPct.toFixed(0)}%)
                    </CoreText>
                  </CoreStack>

                  {hoveredPoint.rageCount > 0 ? (
                    <CoreText
                      variant="caption"
                      tone="error"
                      sx={{ display: "block", mt: 0.5 }}
                    >
                      {hoveredPoint.rageCount} rage clicks
                    </CoreText>
                  ) : null}

                  {hoveredPoint.deadCount > 0 ? (
                    <CoreText
                      variant="caption"
                      tone="warning"
                      sx={{ display: "block", mt: 0.25 }}
                    >
                      {hoveredPoint.deadCount} dead clicks
                    </CoreText>
                  ) : null}

                  {hoveredPoint.topText ? (
                    <CoreText
                      variant="caption"
                      truncate
                      sx={{ display: "block", mt: 0.5 }}
                    >
                      &quot;{hoveredPoint.topText}&quot;
                    </CoreText>
                  ) : null}

                  <CoreText
                    variant="caption"
                    tone="accent"
                    mono
                    truncate
                    sx={{ display: "block", mt: 0.25, fontSize: "0.6875rem" }}
                  >
                    {hoveredPoint.topSelector}
                  </CoreText>
                </CorePaper>
              ) : null}

              {filteredPoints.length === 0 ? (
                <CoreBox
                  sx={{
                    position: "absolute",
                    inset: 0,
                    zIndex: 5,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    p: 3,
                    bgcolor: "rgba(5, 5, 7, 0.65)",
                  }}
                >
                  <CoreEmptyState
                    icon={<CoreIcon name="heatmap" size={28} />}
                    title="No click clusters recorded"
                    description={`No click coordinates recorded for ${selectedPath || "this page"}${selectedDevice ? ` on ${selectedDevice}` : ""}.`}
                  />
                </CoreBox>
              ) : null}
            </CoreBox>
          </CoreBox>
        </CoreSectionCard>

        {/* Top Coordinate Clusters Sidebar */}
        <CoreSectionCard
          title="Top Coordinate Clusters"
          subtitle={`Highest click density zones on ${selectedPath || "/"}`}
          sx={{ minWidth: 0, overflow: "hidden" }}
        >
          {topHotspots.length === 0 ? (
            <CoreEmptyState
              icon={<CoreIcon name="click" size={26} />}
              title="No clusters yet"
              description="Select a route with click data to inspect coordinate clusters."
            />
          ) : (
            <CoreStack
              component="ul"
              spacing={1.25}
              sx={{ listStyle: "none", m: 0, p: 0, minWidth: 0 }}
            >
              {topHotspots.map((pt, idx) => {
                const isSelected = hoveredPoint === pt;
                return (
                  <CoreBox
                    component="li"
                    key={`${pt.xPct}-${pt.yPct}-${idx}`}
                    sx={{ minWidth: 0 }}
                  >
                    <CorePaper
                      component="button"
                      type="button"
                      variant="outlined"
                      onMouseEnter={() => setHoveredPoint(pt)}
                      onMouseLeave={() => setHoveredPoint(null)}
                      onFocus={() => setHoveredPoint(pt)}
                      onBlur={() => setHoveredPoint(null)}
                      onClick={() => setHoveredPoint(pt)}
                      sx={{
                        display: "block",
                        width: "100%",
                        minWidth: 0,
                        overflow: "hidden",
                        p: 1.5,
                        textAlign: "left",
                        cursor: "pointer",
                        bgcolor: isSelected
                          ? "rgba(59, 130, 246, 0.1)"
                          : "background.default",
                        borderColor: isSelected ? "primary.main" : "divider",
                        transition:
                          "border-color 150ms ease, background-color 150ms ease",
                        "&:hover": {
                          borderColor: isSelected
                            ? "primary.main"
                            : "rgba(255, 255, 255, 0.22)",
                          bgcolor: isSelected
                            ? "rgba(59, 130, 246, 0.12)"
                            : "rgba(255, 255, 255, 0.03)",
                        },
                        "&:focus-visible": {
                          outline: "2px solid #60a5fa",
                          outlineOffset: "2px",
                        },
                      }}
                    >
                      <CoreStack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                        justifyContent="space-between"
                        sx={{ minWidth: 0 }}
                      >
                        <CoreText
                          variant="body2"
                          truncate
                          sx={{ fontWeight: 600, minWidth: 0, flex: 1 }}
                        >
                          {pt.topText && pt.topText !== "(no text)"
                            ? pt.topText
                            : `<${pt.topTag}>`}
                        </CoreText>
                        <CoreText
                          variant="caption"
                          tone="accent"
                          tabular
                          sx={{ fontWeight: 700, flexShrink: 0 }}
                        >
                          {pt.count}×
                        </CoreText>
                      </CoreStack>

                      <CoreText
                        variant="caption"
                        tone="secondary"
                        mono
                        truncate
                        sx={{
                          display: "block",
                          mt: 0.5,
                          fontSize: "0.6875rem",
                        }}
                      >
                        {pt.topSelector}
                      </CoreText>

                      <CoreStack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                        justifyContent="space-between"
                        sx={{ mt: 1, minWidth: 0 }}
                      >
                        <CoreText
                          variant="caption"
                          tone="secondary"
                          truncate
                          sx={{ minWidth: 0, fontSize: "0.6875rem" }}
                        >
                          Pos ({pt.xPct.toFixed(0)}%, {pt.yPct.toFixed(0)}%) •{" "}
                          {pt.deviceType}
                        </CoreText>
                        <CoreStack
                          direction="row"
                          spacing={1}
                          alignItems="center"
                          sx={{ flexShrink: 0 }}
                        >
                          {pt.rageCount > 0 ? (
                            <CoreText
                              variant="caption"
                              tone="error"
                              sx={{ fontSize: "0.6875rem" }}
                            >
                              {pt.rageCount} rage
                            </CoreText>
                          ) : null}
                          {pt.deadCount > 0 ? (
                            <CoreText
                              variant="caption"
                              tone="warning"
                              sx={{ fontSize: "0.6875rem" }}
                            >
                              {pt.deadCount} dead
                            </CoreText>
                          ) : null}
                        </CoreStack>
                      </CoreStack>
                    </CorePaper>
                  </CoreBox>
                );
              })}
            </CoreStack>
          )}
        </CoreSectionCard>
      </CoreBox>
    </CoreStack>
  );
}
