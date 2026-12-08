"use client";

import { useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { alpha, useTheme } from "@mui/material/styles";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { BreakdownItem, PathTransitionEdge, UtmAttributionItem } from "@/lib/types";
import { CoreCode, CoreIcon, CoreToggleGroup } from "../core";
import { ChartCard, ChartTooltipContent } from "./ChartCard";

function truncatePath(path: string, maxLen = 24): string {
  if (path.length <= maxLen) return path;
  return `${path.slice(0, maxLen - 1)}…`;
}

interface FlowNode {
  id: string;
  label: string;
  total: number;
  y: number;
  h: number;
  isExit: boolean;
}

export function PathFlowDiagram({
  transitions,
}: {
  transitions: PathTransitionEdge[];
}) {
  const theme = useTheme();
  const [viewMode, setViewMode] = useState<"diagram" | "table">("diagram");
  const [hoveredEdgeIdx, setHoveredEdgeIdx] = useState<number | null>(null);
  const [hoveredNode, setHoveredNode] = useState<{
    side: "from" | "to";
    id: string;
  } | null>(null);

  const flowLayout = useMemo(() => {
    if (!transitions.length) return null;

    const fromTotals = new Map<string, number>();
    const toTotals = new Map<string, number>();

    for (const edge of transitions) {
      fromTotals.set(edge.fromPath, (fromTotals.get(edge.fromPath) ?? 0) + edge.count);
      toTotals.set(edge.toPath, (toTotals.get(edge.toPath) ?? 0) + edge.count);
    }

    const topFrom = Array.from(fromTotals.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7);
    const topTo = Array.from(toTotals.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7);

    const fromSet = new Set(topFrom.map(([k]) => k));
    const toSet = new Set(topTo.map(([k]) => k));

    const visibleEdges = transitions
      .filter((e) => fromSet.has(e.fromPath) && toSet.has(e.toPath))
      .slice(0, 22);

    const svgH = 340;
    const padY = 14;
    const gap = 8;

    const buildNodes = (entries: Array<[string, number]>): FlowNode[] => {
      const count = entries.length;
      if (count === 0) return [];
      const usableH = svgH - padY * 2 - gap * Math.max(0, count - 1);
      const totalWeight = entries.reduce((s, [, v]) => s + v, 0) || 1;
      const minH = 26;
      const rawHeights = entries.map(([, v]) =>
        Math.max(minH, (v / totalWeight) * usableH),
      );
      const sumHeights = rawHeights.reduce((s, h) => s + h, 0);
      const scale = usableH / sumHeights;

      let cursorY = padY;
      return entries.map(([id, total], i) => {
        const h = rawHeights[i] * scale;
        const node: FlowNode = {
          id,
          label: id === "(exit)" ? "Session Exit" : id,
          total,
          y: cursorY,
          h,
          isExit: id === "(exit)",
        };
        cursorY += h + gap;
        return node;
      });
    };

    const leftNodes = buildNodes(topFrom);
    const rightNodes = buildNodes(topTo);

    const leftMap = new Map(leftNodes.map((n) => [n.id, n]));
    const rightMap = new Map(rightNodes.map((n) => [n.id, n]));

    const leftOffsets = new Map<string, number>();
    const rightOffsets = new Map<string, number>();

    const maxEdgeCount = visibleEdges.reduce((m, e) => Math.max(m, e.count), 1);

    const ribbons = visibleEdges.map((edge, idx) => {
      const src = leftMap.get(edge.fromPath)!;
      const dst = rightMap.get(edge.toPath)!;

      const srcOutSum =
        visibleEdges
          .filter((e) => e.fromPath === edge.fromPath)
          .reduce((s, e) => s + e.count, 0) || 1;
      const dstInSum =
        visibleEdges
          .filter((e) => e.toPath === edge.toPath)
          .reduce((s, e) => s + e.count, 0) || 1;

      const srcBand = Math.max(3, (edge.count / srcOutSum) * (src.h - 4));
      const dstBand = Math.max(3, (edge.count / dstInSum) * (dst.h - 4));

      const srcStart = src.y + 2 + (leftOffsets.get(edge.fromPath) ?? 0);
      const dstStart = dst.y + 2 + (rightOffsets.get(edge.toPath) ?? 0);

      leftOffsets.set(edge.fromPath, (leftOffsets.get(edge.fromPath) ?? 0) + srcBand);
      rightOffsets.set(edge.toPath, (rightOffsets.get(edge.toPath) ?? 0) + dstBand);

      return {
        idx,
        edge,
        y1: srcStart + srcBand / 2,
        y2: dstStart + dstBand / 2,
        strokeW: Math.max(2, (srcBand + dstBand) / 2),
        isExit: edge.toPath === "(exit)",
        weightRatio: edge.count / maxEdgeCount,
      };
    });

    return { svgH, leftNodes, rightNodes, ribbons };
  }, [transitions]);

  const activeInfo = useMemo(() => {
    if (!flowLayout) return null;
    if (hoveredEdgeIdx !== null) {
      const r = flowLayout.ribbons[hoveredEdgeIdx];
      if (r) {
        return `${r.edge.fromPath} -> ${r.edge.toPath === "(exit)" ? "Session Exit" : r.edge.toPath} | ${r.edge.count} transitions (${r.edge.uniqueVisitors} visitors)`;
      }
    }
    if (hoveredNode) {
      const list =
        hoveredNode.side === "from" ? flowLayout.leftNodes : flowLayout.rightNodes;
      const node = list.find((n) => n.id === hoveredNode.id);
      if (node) {
        return `${hoveredNode.side === "from" ? "Origin" : "Destination"}: ${node.label} | ${node.total.toLocaleString()} transitions`;
      }
    }
    return null;
  }, [flowLayout, hoveredEdgeIdx, hoveredNode]);

  const maxTransitionCount = transitions.reduce((m, t) => Math.max(m, t.count), 1);

  return (
    <ChartCard
      title="User Navigation Flow"
      subtitle="Proportional page-to-page journeys and exit paths across sessions"
      icon={<CoreIcon name="accountTree" size="small" />}
      iconColor={theme.palette.primary.light}
      action={
        <CoreToggleGroup
          value={viewMode}
          onChange={setViewMode}
          ariaLabel="Flow display mode"
          options={[
            { value: "diagram", label: "Flow Diagram" },
            { value: "table", label: `All (${transitions.length})` },
          ]}
        />
      }
      footer={
        <Stack
          direction="row"
          spacing={2}
          sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}
        >
          <Typography variant="caption" color="text.secondary">
            {activeInfo ?? "Hover any route node or flow ribbon to trace exact transitions"}
          </Typography>
          <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
            <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  bgcolor: "primary.light",
                }}
              />
              <Typography variant="caption" color="text.secondary">
                Navigation
              </Typography>
            </Stack>
            <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  bgcolor: "warning.main",
                }}
              />
              <Typography variant="caption" color="text.secondary">
                Exit
              </Typography>
            </Stack>
          </Stack>
        </Stack>
      }
    >
      {!flowLayout || transitions.length === 0 ? (
        <Box
          sx={{
            height: 256,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Typography variant="body2" color="text.secondary">
            No multi-page transitions recorded in this range yet.
          </Typography>
        </Box>
      ) : viewMode === "diagram" ? (
        <Box sx={{ overflowX: "auto" }}>
          <Box
            component="svg"
            viewBox={`0 0 820 ${flowLayout.svgH}`}
            role="img"
            aria-label="Interactive page transition flow diagram"
            sx={{
              display: "block",
              height: "auto",
              minWidth: 640,
              width: "100%",
              userSelect: "none",
            }}
          >
            <text
              x={16}
              y={10}
              fill={theme.palette.text.secondary}
              fontSize={10}
              fontWeight={600}
              letterSpacing="0.06em"
            >
              ORIGIN PAGE
            </text>
            <text
              x={804}
              y={10}
              textAnchor="end"
              fill={theme.palette.text.secondary}
              fontSize={10}
              fontWeight={600}
              letterSpacing="0.06em"
            >
              NEXT DESTINATION
            </text>

            {flowLayout.ribbons.map((r) => {
              const x1 = 224;
              const x2 = 596;
              const cx = (x1 + x2) / 2;
              const pathD = `M ${x1} ${r.y1} C ${cx} ${r.y1}, ${cx} ${r.y2}, ${x2} ${r.y2}`;

              const isHighlighted =
                hoveredEdgeIdx === r.idx ||
                (hoveredNode?.side === "from" && hoveredNode.id === r.edge.fromPath) ||
                (hoveredNode?.side === "to" && hoveredNode.id === r.edge.toPath);
              const isDimmed =
                (hoveredEdgeIdx !== null || hoveredNode !== null) && !isHighlighted;

              return (
                <path
                  key={`${r.edge.fromPath}-${r.edge.toPath}-${r.idx}`}
                  d={pathD}
                  fill="none"
                  stroke={
                    r.isExit
                      ? theme.palette.warning.main
                      : theme.palette.primary.main
                  }
                  strokeWidth={r.strokeW}
                  strokeOpacity={
                    isHighlighted ? 0.92 : isDimmed ? 0.08 : 0.34 + r.weightRatio * 0.28
                  }
                  style={{ cursor: "pointer", transition: "stroke-opacity 150ms ease" }}
                  onMouseEnter={() => setHoveredEdgeIdx(r.idx)}
                  onMouseLeave={() => setHoveredEdgeIdx(null)}
                />
              );
            })}

            {flowLayout.leftNodes.map((node) => {
              const isActive = hoveredNode?.side === "from" && hoveredNode.id === node.id;
              return (
                <g
                  key={`from-${node.id}`}
                  style={{ cursor: "pointer" }}
                  onMouseEnter={() => setHoveredNode({ side: "from", id: node.id })}
                  onMouseLeave={() => setHoveredNode(null)}
                >
                  <rect
                    x={16}
                    y={node.y}
                    width={208}
                    height={node.h}
                    rx={6}
                    fill={
                      isActive
                        ? theme.palette.action.selected
                        : theme.palette.background.default
                    }
                    stroke={isActive ? theme.palette.primary.light : theme.palette.divider}
                    strokeWidth={1}
                  />
                  <rect
                    x={16}
                    y={node.y}
                    width={4}
                    height={node.h}
                    rx={2}
                    fill={theme.palette.primary.main}
                  />
                  <text
                    x={28}
                    y={node.y + node.h / 2 + 4}
                    fill={theme.palette.text.primary}
                    fontSize={11}
                    fontFamily="ui-monospace, monospace"
                  >
                    {truncatePath(node.label, 22)}
                  </text>
                  <text
                    x={214}
                    y={node.y + node.h / 2 + 4}
                    textAnchor="end"
                    fill={theme.palette.text.secondary}
                    fontSize={11}
                    fontWeight={600}
                  >
                    {node.total}
                  </text>
                </g>
              );
            })}

            {flowLayout.rightNodes.map((node) => {
              const isActive = hoveredNode?.side === "to" && hoveredNode.id === node.id;
              return (
                <g
                  key={`to-${node.id}`}
                  style={{ cursor: "pointer" }}
                  onMouseEnter={() => setHoveredNode({ side: "to", id: node.id })}
                  onMouseLeave={() => setHoveredNode(null)}
                >
                  <rect
                    x={596}
                    y={node.y}
                    width={208}
                    height={node.h}
                    rx={6}
                    fill={
                      node.isExit
                        ? alpha(theme.palette.warning.main, isActive ? 0.2 : 0.08)
                        : isActive
                          ? theme.palette.action.selected
                          : theme.palette.background.default
                    }
                    stroke={
                      isActive
                        ? node.isExit
                          ? theme.palette.warning.light
                          : theme.palette.secondary.main
                        : node.isExit
                          ? alpha(theme.palette.warning.main, 0.35)
                          : theme.palette.divider
                    }
                    strokeWidth={1}
                  />
                  <rect
                    x={800}
                    y={node.y}
                    width={4}
                    height={node.h}
                    rx={2}
                    fill={node.isExit ? theme.palette.warning.main : theme.palette.secondary.main}
                  />
                  <text
                    x={608}
                    y={node.y + node.h / 2 + 4}
                    fill={
                      node.isExit ? theme.palette.warning.light : theme.palette.text.primary
                    }
                    fontSize={11}
                    fontFamily={node.isExit ? "sans-serif" : "ui-monospace, monospace"}
                    fontWeight={node.isExit ? 600 : 400}
                  >
                    {truncatePath(node.label, 22)}
                  </text>
                  <text
                    x={790}
                    y={node.y + node.h / 2 + 4}
                    textAnchor="end"
                    fill={
                      node.isExit ? theme.palette.warning.main : theme.palette.text.secondary
                    }
                    fontSize={11}
                    fontWeight={600}
                  >
                    {node.total}
                  </text>
                </g>
              );
            })}
          </Box>
        </Box>
      ) : (
        <Stack
          spacing={1}
          sx={{
            maxHeight: 320,
            overflowY: "auto",
            scrollbarGutter: "stable",
            overscrollBehavior: "contain",
            pr: 0.5,
          }}
        >
          {transitions.map((t, idx) => {
            const pct = Math.max(4, Math.round((t.count / maxTransitionCount) * 100));
            return (
              <Paper
                key={`${t.fromPath}-${t.toPath}-${idx}`}
                variant="outlined"
                sx={{
                  position: "relative",
                  flexShrink: 0,
                  overflow: "clip",
                  px: 1.75,
                  py: 1.25,
                  bgcolor: "background.default",
                }}
              >
                <Box
                  aria-hidden="true"
                  sx={{
                    position: "absolute",
                    inset: "0 auto 0 0",
                    width: `${pct}%`,
                    bgcolor: alpha(theme.palette.primary.main, 0.1),
                    pointerEvents: "none",
                  }}
                />
                <Stack
                  direction="row"
                  spacing={1.5}
                  useFlexGap
                  sx={{
                    position: "relative",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                  }}
                >
                  <Stack
                    direction="row"
                    spacing={1}
                    useFlexGap
                    sx={{
                      alignItems: "center",
                      minWidth: 0,
                      flex: 1,
                      flexWrap: "wrap",
                      rowGap: 0.5,
                    }}
                  >
                    <CoreCode tone="accent">{t.fromPath}</CoreCode>
                    <CoreIcon name="arrowForward" size={14} color="action" />
                    <CoreCode tone={t.toPath === "(exit)" ? "warning" : "info"}>
                      {t.toPath === "(exit)" ? "Session Exit" : t.toPath}
                    </CoreCode>
                  </Stack>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ flexShrink: 0, fontVariantNumeric: "tabular-nums" }}
                  >
                    <Box
                      component="strong"
                      sx={{ color: "text.primary", fontWeight: 600 }}
                    >
                      {t.count.toLocaleString()}
                    </Box>{" "}
                    ({t.uniqueVisitors} vis)
                  </Typography>
                </Stack>
              </Paper>
            );
          })}
        </Stack>
      )}
    </ChartCard>
  );
}

export function EntryExitComparisonChart({
  entryPages,
  exitPages,
  utmAttribution,
}: {
  entryPages: BreakdownItem[];
  exitPages: BreakdownItem[];
  utmAttribution?: UtmAttributionItem[];
}) {
  const theme = useTheme();
  const [mode, setMode] = useState<"entry-exit" | "utm">("entry-exit");

  const pairedData = useMemo(() => {
    const map = new Map<string, { path: string; entry: number; exit: number }>();
    for (const item of entryPages.slice(0, 8)) {
      map.set(item.label, { path: item.label, entry: item.count, exit: 0 });
    }
    for (const item of exitPages.slice(0, 8)) {
      const existing = map.get(item.label) ?? {
        path: item.label,
        entry: 0,
        exit: 0,
      };
      existing.exit = item.count;
      map.set(item.label, existing);
    }
    return Array.from(map.values())
      .sort((a, b) => b.entry + b.exit - (a.entry + a.exit))
      .slice(0, 7);
  }, [entryPages, exitPages]);

  const utmData = useMemo(
    () =>
      (utmAttribution ?? []).slice(0, 6).map((u) => ({
        name: u.source === "(direct)" ? "Direct" : u.source,
        sessions: u.sessions,
        bounceRate: u.bounceRate,
        avgDepth: u.avgDepth,
      })),
    [utmAttribution],
  );

  return (
    <ChartCard
      title={
        mode === "entry-exit"
          ? "Entry vs Exit Funnel Balance"
          : "Acquisition Quality by Source"
      }
      subtitle={
        mode === "entry-exit"
          ? "Compare where sessions land versus where users drop off"
          : "Sessions and bounce rates across UTM and direct sources"
      }
      icon={<CoreIcon name="route" size="small" />}
      iconColor={theme.palette.secondary.main}
      action={
        <CoreToggleGroup
          value={mode}
          onChange={setMode}
          ariaLabel="Route or attribution view"
          options={[
            { value: "entry-exit", label: "Entry / Exit" },
            { value: "utm", label: "UTM Quality" },
          ]}
        />
      }
    >
      {mode === "entry-exit" ? (
        pairedData.length === 0 ? (
          <Box
            sx={{
              height: 240,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Typography variant="body2" color="text.secondary">
              No session entry/exit data recorded yet.
            </Typography>
          </Box>
        ) : (
          <Box sx={{ height: 256, width: "100%" }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={pairedData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={theme.palette.divider}
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  stroke={theme.palette.text.secondary}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <YAxis
                  type="category"
                  dataKey="path"
                  width={130}
                  stroke={theme.palette.text.secondary}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val: string) => truncatePath(val, 18)}
                />
                <Tooltip
                  cursor={{ fill: "rgba(255, 255, 255, 0.04)" }}
                  content={<ChartTooltipContent />}
                />
                <Bar
                  dataKey="entry"
                  name="Entry Sessions"
                  fill={theme.palette.primary.light}
                  radius={[0, 3, 3, 0]}
                  barSize={10}
                />
                <Bar
                  dataKey="exit"
                  name="Exit Sessions"
                  fill={theme.palette.warning.main}
                  radius={[0, 3, 3, 0]}
                  barSize={10}
                />
              </BarChart>
            </ResponsiveContainer>
          </Box>
        )
      ) : utmData.length === 0 ? (
        <Box
          sx={{
            height: 240,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Typography variant="body2" color="text.secondary">
            No attribution data recorded yet.
          </Typography>
        </Box>
      ) : (
        <Stack spacing={1}>
          {utmData.map((row) => (
            <Paper
              key={row.name}
              variant="outlined"
              sx={{
                px: 1.75,
                py: 1.25,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 2,
                bgcolor: "background.default",
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>
                  {row.name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Avg depth: {row.avgDepth} pages
                </Typography>
              </Box>
              <Stack
                direction="row"
                spacing={2.5}
                sx={{ flexShrink: 0, fontVariantNumeric: "tabular-nums" }}
              >
                <Box sx={{ textAlign: "right" }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {row.sessions.toLocaleString()}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    sessions
                  </Typography>
                </Box>
                <Box sx={{ textAlign: "right" }}>
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 600,
                      color:
                        row.bounceRate > 60
                          ? "error.light"
                          : row.bounceRate > 40
                            ? "warning.light"
                            : "success.light",
                    }}
                  >
                    {row.bounceRate}%
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    bounce
                  </Typography>
                </Box>
              </Stack>
            </Paper>
          ))}
        </Stack>
      )}
    </ChartCard>
  );
}
