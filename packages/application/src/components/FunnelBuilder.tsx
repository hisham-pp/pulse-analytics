"use client";

import { useState } from "react";
import { Plus, Trash2, Play, TrendingDown } from "lucide-react";

interface FunnelStep {
  id: string;
  label: string;
  matchType: "path" | "event" | "click";
  value: string;
}

interface FunnelResult {
  step: number;
  label: string;
  sessions: number;
  conversionPct: number;
  dropOffPct: number;
  avgStepSeconds: number;
}

interface Props {
  appId: string;
  range: string;
  onRun?: (results: FunnelResult[]) => void;
}

export function FunnelBuilder({ appId, range, onRun }: Props) {
  const [steps, setSteps] = useState<FunnelStep[]>([
    { id: "1", label: "Step 1", matchType: "path", value: "/" },
  ]);
  const [results, setResults] = useState<FunnelResult[]>([]);
  const [loading, setLoading] = useState(false);

  function addStep() {
    setSteps([
      ...steps,
      {
        id: Date.now().toString(),
        label: `Step ${steps.length + 1}`,
        matchType: "path",
        value: "",
      },
    ]);
  }

  function removeStep(id: string) {
    if (steps.length > 1) {
      setSteps(steps.filter((s) => s.id !== id));
    }
  }

  function updateStep(id: string, updates: Partial<FunnelStep>) {
    setSteps(steps.map((s) => (s.id === id ? { ...s, ...updates } : s)));
  }

  async function runFunnel() {
    setLoading(true);
    try {
      const res = await fetch("/api/analytics/funnel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appId,
          range,
          steps: steps.map((s) => ({
            label: s.label,
            matchType: s.matchType,
            value: s.value,
          })),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setResults(data.results || []);
        onRun?.(data.results || []);
      }
    } finally {
      setLoading(false);
    }
  }

  const totalSessions = results[0]?.sessions || 0;

  return (
    <div className="space-y-6">
      {/* Step Configuration */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-zinc-200">
            Funnel Steps Configuration
          </h3>
          <button
            type="button"
            onClick={addStep}
            disabled={steps.length >= 10}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Add Step
          </button>
        </div>

        <div className="space-y-3">
          {steps.map((step, idx) => (
            <div
              key={step.id}
              className="flex items-start gap-3 rounded-lg border border-zinc-700 bg-zinc-800/50 p-3"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/15 text-sm font-semibold text-indigo-400">
                {idx + 1}
              </div>

              <div className="flex-1 space-y-2">
                <input
                  type="text"
                  value={step.label}
                  onChange={(e) => updateStep(step.id, { label: e.target.value })}
                  placeholder="Step label"
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-200"
                />

                <div className="grid gap-2 sm:grid-cols-2">
                  <select
                    value={step.matchType}
                    onChange={(e) =>
                      updateStep(step.id, {
                        matchType: e.target.value as FunnelStep["matchType"],
                      })
                    }
                    className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-200"
                  >
                    <option value="path">Page Path</option>
                    <option value="event">Event Name</option>
                    <option value="click">Click Text/Selector</option>
                  </select>

                  <input
                    type="text"
                    value={step.value}
                    onChange={(e) => updateStep(step.id, { value: e.target.value })}
                    placeholder={
                      step.matchType === "path"
                        ? "/page-path"
                        : step.matchType === "event"
                        ? "event_name"
                        : "button text"
                    }
                    className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-200"
                  />
                </div>
              </div>

              {steps.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeStep(step.id)}
                  className="mt-2 rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-700 hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={runFunnel}
          disabled={loading || steps.some((s) => !s.value)}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
        >
          <Play className="h-4 w-4" />
          {loading ? "Running Analysis..." : "Run Funnel Analysis"}
        </button>
      </div>

      {/* Results Visualization */}
      {results.length > 0 && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
          <h3 className="mb-4 text-sm font-semibold text-zinc-200">
            Funnel Results
          </h3>

          <div className="space-y-3">
            {results.map((result, idx) => {
              const width = (result.sessions / totalSessions) * 100;

              return (
                <div key={idx} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-zinc-200">
                        {result.label}
                      </span>
                      {idx > 0 && result.dropOffPct > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 text-xs text-red-400">
                          <TrendingDown className="h-3 w-3" />
                          {result.dropOffPct}% drop-off
                        </span>
                      )}
                    </div>
                    <div className="text-zinc-400">
                      {result.avgStepSeconds > 0 && (
                        <span className="text-xs">
                          ~{result.avgStepSeconds}s
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="relative h-16 overflow-hidden rounded-lg bg-zinc-800">
                    <div
                      className="absolute inset-y-0 left-0 bg-gradient-to-r from-indigo-500 to-purple-500"
                      style={{ width: `${width}%` }}
                    />
                    <div className="relative flex h-full items-center justify-between px-4">
                      <div>
                        <div className="text-2xl font-bold text-white">
                          {result.sessions.toLocaleString()}
                        </div>
                        <div className="text-xs text-zinc-400">sessions</div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-white">
                          {result.conversionPct.toFixed(1)}%
                        </div>
                        <div className="text-xs text-zinc-400">conversion</div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary */}
          <div className="mt-6 rounded-lg bg-zinc-800/50 p-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <div className="text-xs text-zinc-400">Started</div>
                <div className="mt-1 text-xl font-semibold text-white">
                  {totalSessions.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-zinc-400">Completed</div>
                <div className="mt-1 text-xl font-semibold text-white">
                  {results[results.length - 1]?.sessions.toLocaleString() || 0}
                </div>
              </div>
              <div>
                <div className="text-xs text-zinc-400">Overall Conversion</div>
                <div className="mt-1 text-xl font-semibold text-green-400">
                  {results[results.length - 1]?.conversionPct.toFixed(1) || 0}%
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
