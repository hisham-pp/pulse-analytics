"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CoreButton, CoreIconButton } from "@/components/core/CoreButton";
import { CorePaper } from "@/components/core/CoreCard";
import { CoreAlert, CoreChip } from "@/components/core/CoreFeedback";
import { CoreIcon } from "@/components/core/CoreIcon";
import { CoreBox, CoreDivider, CoreStack } from "@/components/core/CoreLayout";
import { CoreDrawer } from "@/components/core/CoreOverlay";
import { CoreCode, CoreText } from "@/components/core/CoreTypography";
import { isSameFrictionItem } from "@/components/FrictionTable";
import { MUTED_ICON_COLORS } from "@/components/theme/mutedColors";
import type { FrictionItem } from "@/lib/types";

interface Props {
  item: FrictionItem | null;
  open: boolean;
  allItems?: readonly FrictionItem[];
  onSelectItem?: (item: FrictionItem) => void;
  onClose: () => void;
  onInspectLiveStream: (path: string, signal: FrictionItem["signal"]) => void;
}

const MONO_FONT_FAMILY =
  'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace';

function FrictionDetailContent({
  item,
  allItems,
  onSelectItem,
  onClose,
  onInspectLiveStream,
}: {
  item: FrictionItem;
  allItems: readonly FrictionItem[];
  onSelectItem?: (item: FrictionItem) => void;
  onClose: () => void;
  onInspectLiveStream: (path: string, signal: FrictionItem["signal"]) => void;
}) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  async function handleCopy(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedKey(null);
      }, 1800);
    } catch {
      // Ignore clipboard failures
    }
  }

  const isRage = item.signal === "rage_click";
  const lastSeenDate = new Date(item.lastSeen);
  const selectorSegments = useMemo(
    () =>
      item.selector
        .split(" > ")
        .map((part) => part.trim())
        .filter(Boolean),
    [item.selector],
  );

  const relatedItems = useMemo(() => {
    const candidates = allItems.filter(
      (candidate) =>
        candidate.path === item.path && !isSameFrictionItem(candidate, item),
    );
    candidates.sort((a, b) => {
      const aSameSelector = a.selector === item.selector ? 1 : 0;
      const bSameSelector = b.selector === item.selector ? 1 : 0;
      if (aSameSelector !== bSameSelector) return bSameSelector - aSameSelector;
      return b.count - a.count;
    });
    return candidates.slice(0, 6);
  }, [allItems, item]);

  return (
    <CoreStack spacing={2.5}>
      <CoreAlert severity={isRage ? "error" : "warning"}>
        {isRage
          ? "Rapid repeated clicks detected on this target — typically caused by slow feedback, broken click handlers, or disabled-looking controls."
          : "Users clicked this non-interactive element expecting a response — consider wiring an action or removing clickable visual cues."}
      </CoreAlert>

      {/* Metrics Strip */}
      <CoreBox
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: 1.25,
        }}
      >
        <CorePaper
          variant="outlined"
          sx={{ p: 1.5, bgcolor: "background.default" }}
        >
          <CoreText variant="caption" tone="secondary">
            Occurrences
          </CoreText>
          <CoreText variant="h6" tabular sx={{ mt: 0.25, fontWeight: 700 }}>
            {item.count.toLocaleString()}
          </CoreText>
        </CorePaper>

        <CorePaper
          variant="outlined"
          sx={{ p: 1.5, bgcolor: "background.default" }}
        >
          <CoreText variant="caption" tone="secondary">
            Unique Visitors
          </CoreText>
          <CoreText variant="h6" tabular sx={{ mt: 0.25, fontWeight: 700 }}>
            {item.uniqueVisitors.toLocaleString()}
          </CoreText>
        </CorePaper>

        <CorePaper
          variant="outlined"
          sx={{ p: 1.5, bgcolor: "background.default" }}
        >
          <CoreText variant="caption" tone="secondary">
            Last Seen
          </CoreText>
          <CoreText variant="body2" tabular sx={{ mt: 0.35, fontWeight: 600 }}>
            {lastSeenDate.toLocaleDateString()}
          </CoreText>
          <CoreText
            variant="caption"
            tone="secondary"
            tabular
            sx={{ display: "block", fontSize: "0.6875rem" }}
          >
            {lastSeenDate.toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </CoreText>
        </CorePaper>
      </CoreBox>

      {/* Full CSS Selector */}
      <CoreStack spacing={1.25}>
        <CoreStack
          direction="row"
          spacing={1}
          alignItems="center"
          justifyContent="space-between"
        >
          <CoreStack direction="row" spacing={1} alignItems="center">
            <CoreIcon
              name="code"
              size={16}
              sx={{ color: MUTED_ICON_COLORS.primary }}
            />
            <CoreText variant="subtitle2">CSS Selector</CoreText>
          </CoreStack>
          <CoreButton
            size="small"
            variant="outlined"
            startIconName={copiedKey === "selector" ? "check" : "copy"}
            color={copiedKey === "selector" ? "success" : "primary"}
            onClick={() => void handleCopy("selector", item.selector)}
          >
            {copiedKey === "selector" ? "Copied" : "Copy Selector"}
          </CoreButton>
        </CoreStack>

        <CorePaper
          variant="outlined"
          sx={{ p: 1.75, bgcolor: "background.default" }}
        >
          <CoreBox
            component="code"
            sx={{
              display: "block",
              fontFamily: MONO_FONT_FAMILY,
              fontSize: "0.78rem",
              lineHeight: 1.65,
              color: "#d8b4fe",
              whiteSpace: "pre-wrap",
              overflowWrap: "anywhere",
              userSelect: "all",
            }}
          >
            {item.selector}
          </CoreBox>
        </CorePaper>

        {selectorSegments.length > 1 ? (
          <CorePaper
            variant="outlined"
            sx={{ p: 1.5, bgcolor: "background.default" }}
          >
            <CoreText
              variant="caption"
              tone="secondary"
              sx={{ display: "block", mb: 1, fontWeight: 600 }}
            >
              DOM Selector Chain ({selectorSegments.length} levels)
            </CoreText>
            <CoreStack spacing={0.75}>
              {selectorSegments.map((segment, index) => {
                const isTarget = index === selectorSegments.length - 1;
                const segKey = `seg-${index}`;
                const isCopied = copiedKey === segKey;
                return (
                  <CoreStack
                    key={`${segment}-${index}`}
                    direction="row"
                    spacing={1}
                    alignItems="center"
                    justifyContent="space-between"
                    sx={{
                      px: 1,
                      py: 0.65,
                      borderRadius: 1,
                      border: "1px solid",
                      borderColor: isTarget ? "primary.main" : "divider",
                      bgcolor: isTarget
                        ? "rgba(59, 130, 246, 0.08)"
                        : "rgba(255, 255, 255, 0.02)",
                    }}
                  >
                    <CoreStack
                      direction="row"
                      spacing={1}
                      alignItems="center"
                      sx={{ minWidth: 0, flex: 1 }}
                    >
                      <CoreText
                        variant="caption"
                        tone="secondary"
                        tabular
                        sx={{ flexShrink: 0, width: 16 }}
                      >
                        {index + 1}.
                      </CoreText>
                      <CoreBox
                        component="code"
                        sx={{
                          fontFamily: MONO_FONT_FAMILY,
                          fontSize: "0.75rem",
                          color: isTarget ? "primary.light" : "text.primary",
                          overflowWrap: "anywhere",
                        }}
                      >
                        {segment}
                      </CoreBox>
                    </CoreStack>
                    <CoreStack
                      direction="row"
                      spacing={0.5}
                      alignItems="center"
                      sx={{ flexShrink: 0 }}
                    >
                      {isTarget ? (
                        <CoreChip size="small" color="primary" label="Target" />
                      ) : null}
                      <CoreIconButton
                        icon={isCopied ? "check" : "copy"}
                        iconSize={14}
                        size="small"
                        aria-label={`Copy selector segment ${segment}`}
                        onClick={() => void handleCopy(segKey, segment)}
                        sx={{
                          color: isCopied ? "success.light" : "text.secondary",
                        }}
                      />
                    </CoreStack>
                  </CoreStack>
                );
              })}
            </CoreStack>
          </CorePaper>
        ) : null}
      </CoreStack>

      {/* Element & Page Details */}
      <CorePaper
        variant="outlined"
        sx={{ p: 1.75, bgcolor: "background.default" }}
      >
        <CoreText variant="subtitle2" sx={{ mb: 1.25 }}>
          Element &amp; Route Details
        </CoreText>
        <CoreStack spacing={1.25}>
          <CoreStack
            direction="row"
            spacing={1.5}
            alignItems="center"
            justifyContent="space-between"
          >
            <CoreText variant="caption" tone="secondary">
              HTML Tag
            </CoreText>
            <CoreCode>&lt;{item.tag}&gt;</CoreCode>
          </CoreStack>

          <CoreDivider />

          <CoreBox>
            <CoreText
              variant="caption"
              tone="secondary"
              sx={{ display: "block", mb: 0.5 }}
            >
              Element Text
            </CoreText>
            <CoreText
              variant="body2"
              sx={{
                overflowWrap: "anywhere",
                color:
                  item.text && item.text !== "(no text)"
                    ? "text.primary"
                    : "text.secondary",
              }}
            >
              {item.text && item.text !== "(no text)"
                ? item.text
                : "(no text captured)"}
            </CoreText>
          </CoreBox>

          <CoreDivider />

          <CoreStack
            direction="row"
            spacing={1}
            alignItems="center"
            justifyContent="space-between"
          >
            <CoreBox sx={{ minWidth: 0, flex: 1 }}>
              <CoreText
                variant="caption"
                tone="secondary"
                sx={{ display: "block", mb: 0.5 }}
              >
                Page Path
              </CoreText>
              <CoreBox
                component="code"
                sx={{
                  display: "block",
                  fontFamily: MONO_FONT_FAMILY,
                  fontSize: "0.78rem",
                  color: "primary.light",
                  overflowWrap: "anywhere",
                }}
              >
                {item.path}
              </CoreBox>
            </CoreBox>
            <CoreIconButton
              icon={copiedKey === "path" ? "check" : "copy"}
              iconSize={15}
              size="small"
              aria-label={`Copy path ${item.path}`}
              onClick={() => void handleCopy("path", item.path)}
              sx={{
                flexShrink: 0,
                color:
                  copiedKey === "path" ? "success.light" : "text.secondary",
              }}
            />
          </CoreStack>
        </CoreStack>
      </CorePaper>

      {/* Related Friction Selectors on Same Route */}
      {relatedItems.length > 0 && onSelectItem ? (
        <CoreStack spacing={1}>
          <CoreText variant="subtitle2">
            Other Friction Selectors on {item.path}
          </CoreText>
          <CoreStack spacing={0.75}>
            {relatedItems.map((related, idx) => {
              const relatedIsRage = related.signal === "rage_click";
              const sameSelector = related.selector === item.selector;
              return (
                <CorePaper
                  key={`${related.signal}-${related.selector}-${idx}`}
                  component="button"
                  type="button"
                  variant="outlined"
                  onClick={() => onSelectItem(related)}
                  sx={{
                    width: "100%",
                    minWidth: 0,
                    p: 1.25,
                    textAlign: "left",
                    cursor: "pointer",
                    bgcolor: "background.default",
                    borderColor: sameSelector ? "primary.main" : "divider",
                    "&:hover": {
                      borderColor: "rgba(255, 255, 255, 0.25)",
                      bgcolor: "rgba(255, 255, 255, 0.03)",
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
                    <CoreStack
                      direction="row"
                      spacing={1}
                      alignItems="center"
                      sx={{ minWidth: 0, flex: 1 }}
                    >
                      <CoreChip
                        size="small"
                        variant="outlined"
                        color={relatedIsRage ? "error" : "warning"}
                        label={relatedIsRage ? "Rage" : "Dead"}
                      />
                      <CoreText
                        variant="caption"
                        mono
                        truncate
                        sx={{ color: "#d8b4fe", minWidth: 0, flex: 1 }}
                      >
                        {related.selector}
                      </CoreText>
                    </CoreStack>
                    <CoreText
                      variant="caption"
                      tone="secondary"
                      tabular
                      sx={{ flexShrink: 0, fontWeight: 600 }}
                    >
                      {related.count.toLocaleString()}×
                    </CoreText>
                  </CoreStack>
                </CorePaper>
              );
            })}
          </CoreStack>
        </CoreStack>
      ) : null}

      <CoreDivider />

      {/* Footer Actions */}
      <CoreStack
        direction="row"
        spacing={1.25}
        justifyContent="flex-end"
        sx={{ pt: 0.5 }}
      >
        <CoreButton variant="outlined" onClick={onClose}>
          Close
        </CoreButton>
        <CoreButton
          variant="contained"
          endIconName="outbound"
          onClick={() => onInspectLiveStream(item.path, item.signal)}
        >
          Inspect in Live Stream
        </CoreButton>
      </CoreStack>
    </CoreStack>
  );
}

export function FrictionDetailDrawer({
  item,
  open,
  allItems = [],
  onSelectItem,
  onClose,
  onInspectLiveStream,
}: Props) {
  const isRage = item?.signal === "rage_click";

  return (
    <CoreDrawer
      open={open && Boolean(item)}
      onClose={onClose}
      title={item ? `<${item.tag}> on ${item.path}` : "Friction Signal Details"}
      subtitle={
        item
          ? "Full CSS selector and friction telemetry breakdown"
          : undefined
      }
      width={560}
      headerAction={
        item ? (
          <CoreChip
            size="small"
            variant="outlined"
            color={isRage ? "error" : "warning"}
            label={isRage ? "Rage Click" : "Dead Click"}
          />
        ) : undefined
      }
    >
      {item ? (
        <FrictionDetailContent
          key={`${item.signal}::${item.path}::${item.selector}`}
          item={item}
          allItems={allItems}
          onSelectItem={onSelectItem}
          onClose={onClose}
          onInspectLiveStream={onInspectLiveStream}
        />
      ) : null}
    </CoreDrawer>
  );
}
