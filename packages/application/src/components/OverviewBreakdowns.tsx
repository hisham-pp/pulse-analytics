"use client";

import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { BreakdownItem, UtmAttributionItem } from "@/lib/types";
import {
  BrowserIcon,
  CountryFlag,
  DeviceIcon,
  OsIcon,
  SiteFavicon,
} from "@/components/AnalyticsIcons";
import { CoreIconify } from "@/components/core/CoreIconify";
import { resolveWebsiteIcon } from "@/components/core/iconMappings";

export type BreakdownKind =
  | "default"
  | "country"
  | "browser"
  | "os"
  | "device";

function renderBreakdownLabel(label: string, kind: BreakdownKind) {
  switch (kind) {
    case "country":
      return <CountryFlag country={label} />;
    case "browser":
      return <BrowserIcon browser={label} showName />;
    case "os":
      return <OsIcon os={label} showName />;
    case "device":
      return <DeviceIcon device={label} showName />;
    default:
      return label;
  }
}

export function BreakdownCard({
  title,
  items,
  emptyLabel = "No data yet",
  kind = "default",
}: {
  title: string;
  items: BreakdownItem[];
  emptyLabel?: string;
  kind?: BreakdownKind;
}) {
  const max = items.reduce((acc, item) => Math.max(acc, item.count), 1);

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-zinc-200">{title}</h3>
        <span className="text-xs text-zinc-500">Events / Visitors</span>
      </div>
      {items.length === 0 ? (
        <p className="py-6 text-center text-xs text-zinc-500">{emptyLabel}</p>
      ) : (
        <ul className="space-y-2.5">
          {items.map((item) => {
            const pct = Math.max(4, Math.round((item.count / max) * 100));
            return (
              <li key={item.label} className="relative overflow-hidden rounded-lg">
                <div
                  className="absolute inset-y-0 left-0 rounded-lg bg-indigo-500/12"
                  style={{ width: `${pct}%` }}
                />
                <div className="relative flex items-center justify-between px-3 py-1.5 text-xs">
                  <span className="min-w-0 truncate pr-3 font-medium text-zinc-200">
                    {renderBreakdownLabel(item.label, kind)}
                  </span>
                  <span className="shrink-0 tabular-nums text-zinc-400">
                    <strong className="font-semibold text-zinc-100">
                      {item.count.toLocaleString()}
                    </strong>{" "}
                    <span className="text-zinc-500">({item.uniqueVisitors})</span>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

type ReferrerTabId = "referrers" | "utm";

export function ReferrersCard({
  referrers,
  utmAttribution,
}: {
  referrers: BreakdownItem[];
  utmAttribution: UtmAttributionItem[];
}) {
  const [activeTab, setActiveTab] = useState<ReferrerTabId>("referrers");
  const baseId = useId();
  const refTabRef = useRef<HTMLButtonElement | null>(null);
  const utmTabRef = useRef<HTMLButtonElement | null>(null);

  const sortedReferrers = useMemo(() => {
    return [...referrers].sort((a, b) => {
      const aDirect = a.label === "Direct / None" ? 1 : 0;
      const bDirect = b.label === "Direct / None" ? 1 : 0;
      if (aDirect !== bDirect) return aDirect - bDirect;
      if (b.uniqueVisitors !== a.uniqueVisitors) {
        return b.uniqueVisitors - a.uniqueVisitors;
      }
      return b.count - a.count;
    });
  }, [referrers]);

  const filteredUtm = useMemo(() => {
    return utmAttribution.filter(
      (item) =>
        !(
          item.source === "(direct)" &&
          item.medium === "(none)" &&
          item.campaign === "(none)"
        ),
    );
  }, [utmAttribution]);

  const maxReferrerVisitors = sortedReferrers.reduce(
    (acc, item) => Math.max(acc, item.uniqueVisitors),
    1,
  );
  const maxUtmVisitors = filteredUtm.reduce(
    (acc, item) => Math.max(acc, item.visitors),
    1,
  );

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (
      event.key !== "ArrowLeft" &&
      event.key !== "ArrowRight" &&
      event.key !== "Home" &&
      event.key !== "End"
    ) {
      return;
    }

    event.preventDefault();
    const nextTab: ReferrerTabId =
      event.key === "Home"
        ? "referrers"
        : event.key === "End"
          ? "utm"
          : activeTab === "referrers"
            ? "utm"
            : "referrers";

    setActiveTab(nextTab);
    if (nextTab === "referrers") {
      refTabRef.current?.focus();
    } else {
      utmTabRef.current?.focus();
    }
  }

  const refTabId = `${baseId}-referrers-tab`;
  const utmTabId = `${baseId}-utm-tab`;

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="mb-4 flex items-center justify-between border-b border-zinc-800/80">
        <div
          role="tablist"
          aria-label="Referrer and UTM views"
          className="flex items-center gap-4"
        >
          <button
            ref={refTabRef}
            id={refTabId}
            type="button"
            role="tab"
            aria-selected={activeTab === "referrers"}
            tabIndex={activeTab === "referrers" ? 0 : -1}
            onClick={() => setActiveTab("referrers")}
            onKeyDown={handleTabKeyDown}
            className={`relative pb-2.5 text-sm font-medium transition ${
              activeTab === "referrers"
                ? "text-white after:absolute after:inset-x-0 after:bottom-0 after:border-b-2 after:border-indigo-400"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Referrers
          </button>
          <button
            ref={utmTabRef}
            id={utmTabId}
            type="button"
            role="tab"
            aria-selected={activeTab === "utm"}
            tabIndex={activeTab === "utm" ? 0 : -1}
            onClick={() => setActiveTab("utm")}
            onKeyDown={handleTabKeyDown}
            className={`relative pb-2.5 text-sm font-medium transition ${
              activeTab === "utm"
                ? "text-white after:absolute after:inset-x-0 after:bottom-0 after:border-b-2 after:border-indigo-400"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            UTM Parameters
          </button>
        </div>
        <span className="pb-2.5 text-xs uppercase tracking-wider text-zinc-500">
          Visitors
        </span>
      </div>

      <div
        role="tabpanel"
        aria-labelledby={refTabId}
        hidden={activeTab !== "referrers"}
      >
        {sortedReferrers.length === 0 ? (
          <p className="py-6 text-center text-xs text-zinc-500">
            No referrers recorded yet.
          </p>
        ) : (
          <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {sortedReferrers.map((item) => {
              const pct = Math.max(
                4,
                Math.round((item.uniqueVisitors / maxReferrerVisitors) * 100),
              );
              return (
                <li
                  key={item.label}
                  className="relative overflow-hidden rounded-lg"
                  title={`${item.label} • ${item.uniqueVisitors.toLocaleString()} visitors (${item.count.toLocaleString()} pageviews)`}
                >
                  <div
                    className="absolute inset-y-0 left-0 rounded-lg bg-zinc-800/70"
                    style={{ width: `${pct}%` }}
                  />
                  <div className="relative flex items-center justify-between px-3 py-1.5 text-xs">
                    <span className="flex min-w-0 items-center gap-2.5 pr-3 font-medium text-zinc-200">
                      <SiteFavicon domain={item.label} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums text-zinc-100">
                      {item.uniqueVisitors.toLocaleString()}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div
        role="tabpanel"
        aria-labelledby={utmTabId}
        hidden={activeTab !== "utm"}
      >
        {filteredUtm.length === 0 ? (
          <p className="py-6 text-center text-xs text-zinc-500">
            No UTM parameters recorded yet.
          </p>
        ) : (
          <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {filteredUtm.map((item) => {
              const pct = Math.max(
                4,
                Math.round((item.visitors / maxUtmVisitors) * 100),
              );
              const subParts = [
                item.medium !== "(none)" ? item.medium : null,
                item.campaign !== "(none)" ? item.campaign : null,
              ].filter(Boolean);
              const key = `${item.source}|${item.medium}|${item.campaign}`;

              return (
                <li key={key} className="relative overflow-hidden rounded-lg">
                  <div
                    className="absolute inset-y-0 left-0 rounded-lg bg-indigo-500/15"
                    style={{ width: `${pct}%` }}
                  />
                  <div className="relative flex items-center justify-between px-3 py-1.5 text-xs">
                    <span className="flex min-w-0 items-center gap-2 pr-3">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-zinc-800/80">
                        {(() => {
                          const mappedSource = resolveWebsiteIcon(item.source);
                          return mappedSource ? (
                            <CoreIconify
                              icon={mappedSource.icon}
                              color={mappedSource.color}
                              size={14}
                            />
                          ) : (
                            <CoreIconify
                              icon="lucide:tag"
                              color="#818cf8"
                              size={14}
                            />
                          );
                        })()}
                      </span>
                      <span className="truncate font-medium text-zinc-200">
                        {item.source}
                      </span>
                      {subParts.length > 0 && (
                        <span className="truncate text-zinc-500">
                          / {subParts.join(" / ")}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums text-zinc-100">
                      {item.visitors.toLocaleString()}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
