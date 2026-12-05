import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type {
  AnalyticsApp,
  DashboardSummary,
  FunnelStepConfig,
  FunnelStepResult,
  JourneyTimelineResponse,
  TimeRange,
} from "@/lib/types";

export interface AnalyticsSummaryParams {
  appId: string;
  range: TimeRange;
  country?: string | null;
  browser?: string | null;
  os?: string | null;
  device?: string | null;
  utmSource?: string | null;
  path?: string | null;
  referrer?: string | null;
  eventType?: string | null;
  visitorType?: string | null;
  propKey?: string | null;
  propValue?: string | null;
  search?: string | null;
}

export interface AnalyticsFiltersParams {
  appId: string;
  range: TimeRange;
}

export interface FilterOptions {
  countries: string[];
  browsers: string[];
  operatingSystems: string[];
  devices: string[];
  utmSources: string[];
  paths: string[];
  referrers: string[];
}

export interface JourneyTimelineParams {
  appId: string;
  identity?: string | null;
  sessionId?: string | null;
  range?: TimeRange;
}

export interface CreateAppRequest {
  name: string;
  slug?: string;
  allowedOrigins?: string[];
}

export interface UpdateAppRequest {
  id: string;
  name?: string;
  allowedOrigins?: string[];
}

export interface RunFunnelRequest {
  appId: string;
  range: TimeRange;
  steps: Array<{
    label: string;
    matchType: FunnelStepConfig["matchType"];
    value: string;
  }>;
  country?: string | null;
  browser?: string | null;
  os?: string | null;
  device?: string | null;
  utmSource?: string | null;
  propKey?: string | null;
  propValue?: string | null;
}

export type ExportFormat = "csv" | "json";

export interface ExportAnalyticsRequest extends AnalyticsSummaryParams {
  format: ExportFormat;
}

function buildAnalyticsSearchParams(params: AnalyticsSummaryParams): URLSearchParams {
  const searchParams = new URLSearchParams({
    appId: params.appId,
    range: params.range,
  });

  const optionalEntries: Array<[string, string | null | undefined]> = [
    ["country", params.country],
    ["browser", params.browser],
    ["os", params.os],
    ["device", params.device],
    ["utmSource", params.utmSource],
    ["path", params.path],
    ["referrer", params.referrer],
    ["eventType", params.eventType],
    ["visitorType", params.visitorType],
    ["propKey", params.propKey],
    ["propValue", params.propValue],
    ["search", params.search],
  ];

  for (const [key, value] of optionalEntries) {
    if (value) {
      searchParams.set(key, value);
    }
  }

  return searchParams;
}

function getErrorMessage(payload: unknown, fallback: string): string {
  if (
    payload &&
    typeof payload === "object" &&
    "error" in payload &&
    typeof (payload as { error?: unknown }).error === "string"
  ) {
    return (payload as { error: string }).error;
  }
  return fallback;
}

export function extractApiErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "data" in error) {
    return getErrorMessage((error as { data?: unknown }).data, fallback);
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export const analyticsApi = createApi({
  reducerPath: "analyticsApi",
  baseQuery: fetchBaseQuery({ baseUrl: "/api" }),
  tagTypes: ["Analytics", "Filters", "Journey", "Apps"],
  endpoints: (builder) => ({
    getApps: builder.query<AnalyticsApp[], void>({
      query: () => "/apps",
      transformResponse: (response: { apps?: AnalyticsApp[] }) =>
        response.apps ?? [],
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "Apps" as const, id })),
              { type: "Apps" as const, id: "LIST" },
            ]
          : [{ type: "Apps" as const, id: "LIST" }],
    }),

    createApp: builder.mutation<AnalyticsApp, CreateAppRequest>({
      query: (body) => ({
        url: "/apps",
        method: "POST",
        body,
      }),
      transformResponse: (response: { app: AnalyticsApp }) => response.app,
      invalidatesTags: [{ type: "Apps", id: "LIST" }],
    }),

    updateApp: builder.mutation<AnalyticsApp, UpdateAppRequest>({
      query: (body) => ({
        url: "/apps",
        method: "PATCH",
        body,
      }),
      transformResponse: (response: { app: AnalyticsApp }) => response.app,
      invalidatesTags: (_result, _error, arg) => [
        { type: "Apps", id: arg.id },
        { type: "Apps", id: "LIST" },
      ],
    }),

    deleteApp: builder.mutation<{ ok: boolean }, string>({
      query: (id) => ({
        url: `/apps?id=${encodeURIComponent(id)}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Apps", id },
        { type: "Apps", id: "LIST" },
        "Analytics",
        "Filters",
        "Journey",
      ],
    }),

    getAnalyticsSummary: builder.query<DashboardSummary, AnalyticsSummaryParams>({
      query: (params) =>
        `/analytics?${buildAnalyticsSearchParams(params).toString()}`,
      providesTags: (_result, _error, arg) => [
        { type: "Analytics", id: arg.appId },
        "Analytics",
      ],
    }),

    getAnalyticsFilters: builder.query<FilterOptions, AnalyticsFiltersParams>({
      query: ({ appId, range }) =>
        `/analytics/filters?${new URLSearchParams({ appId, range }).toString()}`,
      providesTags: (_result, _error, arg) => [
        { type: "Filters", id: arg.appId },
        "Filters",
      ],
    }),

    getJourneyTimeline: builder.query<
      JourneyTimelineResponse,
      JourneyTimelineParams
    >({
      query: ({ appId, identity, sessionId, range }) => {
        const params = new URLSearchParams({ appId });
        if (identity) params.set("identity", identity);
        if (sessionId) params.set("sessionId", sessionId);
        if (range) params.set("range", range);
        return `/analytics/journey?${params.toString()}`;
      },
      providesTags: (_result, _error, arg) => [
        {
          type: "Journey",
          id: `${arg.appId}:${arg.identity || arg.sessionId || ""}`,
        },
        "Journey",
      ],
    }),

    runFunnelAnalysis: builder.mutation<FunnelStepResult[], RunFunnelRequest>({
      query: (body) => ({
        url: "/analytics/funnel",
        method: "POST",
        body,
      }),
      transformResponse: (response: {
        steps?: FunnelStepResult[];
        results?: FunnelStepResult[];
      }) => response.steps ?? response.results ?? [],
    }),

    exportAnalytics: builder.mutation<
      { filename: string },
      ExportAnalyticsRequest
    >({
      async queryFn({ format, ...params }) {
        try {
          const searchParams = buildAnalyticsSearchParams(params);
          searchParams.set("format", format);

          const res = await fetch(
            `/api/analytics/export?${searchParams.toString()}`,
          );

          if (!res.ok) {
            const text = await res.text();
            return {
              error: {
                status: res.status,
                data: text || "Failed to export analytics",
              },
            };
          }

          const blob = await res.blob();
          const disposition = res.headers.get("Content-Disposition") ?? "";
          const match = /filename="([^"]+)"/.exec(disposition);
          const filename =
            match?.[1] ?? `pulse-events-${params.range}.${format}`;

          if (typeof window !== "undefined") {
            const objectUrl = URL.createObjectURL(blob);
            const anchor = document.createElement("a");
            anchor.href = objectUrl;
            anchor.download = filename;
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            URL.revokeObjectURL(objectUrl);
          }

          return { data: { filename } };
        } catch (err) {
          return {
            error: {
              status: "FETCH_ERROR",
              error: err instanceof Error ? err.message : "Export failed",
            },
          };
        }
      },
    }),
  }),
});

export const {
  useGetAppsQuery,
  useCreateAppMutation,
  useUpdateAppMutation,
  useDeleteAppMutation,
  useGetAnalyticsSummaryQuery,
  useGetAnalyticsFiltersQuery,
  useGetJourneyTimelineQuery,
  useRunFunnelAnalysisMutation,
  useExportAnalyticsMutation,
} = analyticsApi;
