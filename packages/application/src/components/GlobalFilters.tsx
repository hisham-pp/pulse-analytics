"use client";

import { useState } from "react";
import Box from "@mui/material/Box";
import CardContent from "@mui/material/CardContent";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { CoreAutocomplete } from "./core/CoreAutocomplete";
import { CoreButton } from "./core/CoreButton";
import { CoreCard } from "./core/CoreCard";
import { CoreChip } from "./core/CoreFeedback";
import { CoreCollapse } from "./core/CoreLayout";
import type { TimeRange } from "@/lib/types";
import {
  type FilterOptions,
  useGetAnalyticsFiltersQuery,
  useGetSpecialEventsQuery,
} from "@/store/services/analyticsApi";

export interface FilterState {
  country: string | null;
  browser: string | null;
  os: string | null;
  device: string | null;
  utmSource: string | null;
  path: string | null;
  referrer: string | null;
  eventName?: string | null;
  eventType?: string | null;
}

interface Props {
  appId: string;
  range: string;
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  onExport: (format: "csv" | "json") => Promise<void> | void;
}

const EMPTY_OPTIONS: FilterOptions = {
  countries: [],
  browsers: [],
  operatingSystems: [],
  devices: [],
  utmSources: [],
  paths: [],
  referrers: [],
};

const FILTER_LABELS: Array<{ key: keyof FilterState; label: string }> = [
  { key: "path", label: "Page" },
  { key: "country", label: "Country" },
  { key: "browser", label: "Browser" },
  { key: "os", label: "OS" },
  { key: "device", label: "Device" },
  { key: "referrer", label: "Referrer" },
  { key: "utmSource", label: "UTM" },
  { key: "eventName", label: "Event" },
  { key: "eventType", label: "Signal" },
];

export function GlobalFilters({
  appId,
  range,
  filters,
  onFiltersChange,
  onExport,
}: Props) {
  const [showFilters, setShowFilters] = useState(false);
  const [exporting, setExporting] = useState(false);

  const { data: options = EMPTY_OPTIONS } = useGetAnalyticsFiltersQuery(
    { appId, range: range as TimeRange },
    { skip: !appId },
  );
  const { data: specialEvents = [] } = useGetSpecialEventsQuery(appId, {
    skip: !appId,
  });

  const activeEntries = FILTER_LABELS.flatMap(({ key, label }) => {
    const value = filters[key];
    return value ? [{ key, label, value }] : [];
  });
  const activeFilterCount = activeEntries.length;

  function clearFilters() {
    onFiltersChange({
      country: null,
      browser: null,
      os: null,
      device: null,
      utmSource: null,
      path: null,
      referrer: null,
      eventName: null,
      eventType: null,
    });
  }

  async function handleExport(format: "csv" | "json") {
    setExporting(true);
    try {
      await onExport(format);
    } finally {
      setExporting(false);
    }
  }

  return (
    <CoreCard>
      <CardContent sx={{ p: 1.75, "&:last-child": { pb: 1.75 } }}>
        <Stack
          direction="row"
          spacing={1.5}
          sx={{
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 1,
          }}
        >
          <Stack
            direction="row"
            spacing={1}
            sx={{ alignItems: "center", flexWrap: "wrap", gap: 1 }}
          >
            <CoreButton
              size="small"
              variant={showFilters || activeFilterCount > 0 ? "contained" : "outlined"}
              color="primary"
              startIconName="filter"
              aria-expanded={showFilters}
              onClick={() => setShowFilters(!showFilters)}
            >
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </CoreButton>

            {activeEntries.map(({ key, label, value }) => (
              <CoreChip
                key={key}
                label={`${label}: ${value}`}
                color="primary"
                variant="outlined"
                onDelete={() =>
                  onFiltersChange({
                    ...filters,
                    [key]: null,
                  })
                }
              />
            ))}

            {activeFilterCount > 0 && (
              <CoreButton
                size="small"
                variant="text"
                startIconName="close"
                onClick={clearFilters}
              >
                Clear all
              </CoreButton>
            )}
          </Stack>

          <Stack direction="row" spacing={1}>
            <CoreButton
              size="small"
              variant="outlined"
              startIconName="download"
              disabled={exporting}
              onClick={() => handleExport("csv")}
            >
              Export CSV
            </CoreButton>
            <CoreButton
              size="small"
              variant="outlined"
              startIconName="download"
              disabled={exporting}
              onClick={() => handleExport("json")}
            >
              JSON
            </CoreButton>
          </Stack>
        </Stack>

        <CoreCollapse in={showFilters}>
          <Divider sx={{ my: 2 }} />
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Typography
                component="label"
                htmlFor="filter-country"
                variant="caption"
                color="text.secondary"
                sx={{ display: "block", mb: 0.75, fontWeight: 500 }}
              >
                Country
              </Typography>
              <CoreAutocomplete
                inputId="filter-country"
                inputName="country"
                ariaLabel="Filter by country"
                value={filters.country}
                onChange={(_, newValue) =>
                  onFiltersChange({ ...filters, country: newValue })
                }
                options={options.countries}
                placeholder="All countries"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Typography
                component="label"
                htmlFor="filter-browser"
                variant="caption"
                color="text.secondary"
                sx={{ display: "block", mb: 0.75, fontWeight: 500 }}
              >
                Browser
              </Typography>
              <CoreAutocomplete
                inputId="filter-browser"
                inputName="browser"
                ariaLabel="Filter by browser"
                value={filters.browser}
                onChange={(_, newValue) =>
                  onFiltersChange({ ...filters, browser: newValue })
                }
                options={options.browsers}
                placeholder="All browsers"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Typography
                component="label"
                htmlFor="filter-os"
                variant="caption"
                color="text.secondary"
                sx={{ display: "block", mb: 0.75, fontWeight: 500 }}
              >
                Operating System
              </Typography>
              <CoreAutocomplete
                inputId="filter-os"
                inputName="os"
                ariaLabel="Filter by operating system"
                value={filters.os}
                onChange={(_, newValue) =>
                  onFiltersChange({ ...filters, os: newValue })
                }
                options={options.operatingSystems}
                placeholder="All operating systems"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Typography
                component="label"
                htmlFor="filter-device"
                variant="caption"
                color="text.secondary"
                sx={{ display: "block", mb: 0.75, fontWeight: 500 }}
              >
                Device Type
              </Typography>
              <CoreAutocomplete
                inputId="filter-device"
                inputName="device"
                ariaLabel="Filter by device type"
                value={filters.device}
                onChange={(_, newValue) =>
                  onFiltersChange({ ...filters, device: newValue })
                }
                options={options.devices}
                placeholder="All devices"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Typography
                component="label"
                htmlFor="filter-path"
                variant="caption"
                color="text.secondary"
                sx={{ display: "block", mb: 0.75, fontWeight: 500 }}
              >
                Page Path
              </Typography>
              <CoreAutocomplete
                inputId="filter-path"
                inputName="path"
                ariaLabel="Filter by page path"
                value={filters.path}
                onChange={(_, newValue) =>
                  onFiltersChange({ ...filters, path: newValue })
                }
                options={options.paths}
                placeholder="All paths"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Typography
                component="label"
                htmlFor="filter-referrer"
                variant="caption"
                color="text.secondary"
                sx={{ display: "block", mb: 0.75, fontWeight: 500 }}
              >
                Referrer
              </Typography>
              <CoreAutocomplete
                inputId="filter-referrer"
                inputName="referrer"
                ariaLabel="Filter by referrer"
                value={filters.referrer}
                onChange={(_, newValue) =>
                  onFiltersChange({ ...filters, referrer: newValue })
                }
                options={options.referrers}
                placeholder="All referrers"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Typography
                component="label"
                htmlFor="filter-utm"
                variant="caption"
                color="text.secondary"
                sx={{ display: "block", mb: 0.75, fontWeight: 500 }}
              >
                UTM Source
              </Typography>
              <CoreAutocomplete
                inputId="filter-utm"
                inputName="utmSource"
                ariaLabel="Filter by UTM source"
                value={filters.utmSource}
                onChange={(_, newValue) =>
                  onFiltersChange({ ...filters, utmSource: newValue })
                }
                options={options.utmSources}
                placeholder="All sources"
              />
            </Grid>

            {specialEvents.length > 0 && (
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Box>
                  <Typography
                    component="label"
                    htmlFor="filter-special-event"
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: "block", mb: 0.75, fontWeight: 500 }}
                  >
                    Special Event
                  </Typography>
                  <CoreAutocomplete
                    inputId="filter-special-event"
                    inputName="eventName"
                    ariaLabel="Filter by special event"
                    value={
                      specialEvents.find(
                        (ev) => ev.event_key === (filters.eventName ?? null),
                      ) || null
                    }
                    onChange={(_, newValue) =>
                      onFiltersChange({
                        ...filters,
                        eventName: newValue ? newValue.event_key : null,
                      })
                    }
                    options={specialEvents}
                    getOptionLabel={(opt) =>
                      typeof opt === "string"
                        ? opt
                        : `${opt.name} (${opt.event_key})`
                    }
                    isOptionEqualToValue={(a, b) => a.event_key === b.event_key}
                    placeholder="All events"
                  />
                </Box>
              </Grid>
            )}
          </Grid>
        </CoreCollapse>
      </CardContent>
    </CoreCard>
  );
}
