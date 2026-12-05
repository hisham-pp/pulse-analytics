"use client";

import {
  Activity,
  BarChart3,
  Code2,
  Flame,
  Filter as FilterIcon,
  MousePointerClick,
  TrendingUp,
  Users,
  AlertTriangle,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";

type TabId = "overview" | "behavior" | "clicks" | "friction" | "heatmap" | "funnel" | "users" | "events" | "setup";

interface Props {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
}

const tabs = [
  { id: "overview" as const, label: "Overview", icon: BarChart3 },
  { id: "behavior" as const, label: "Behavior & Flows", icon: TrendingUp },
  { id: "clicks" as const, label: "Click Tracking", icon: MousePointerClick },
  { id: "friction" as const, label: "Friction Signals", icon: AlertTriangle },
  { id: "heatmap" as const, label: "Click Heatmap", icon: Flame },
  { id: "funnel" as const, label: "Funnel Builder", icon: FilterIcon },
  { id: "users" as const, label: "Users & Visitors", icon: Users },
  { id: "events" as const, label: "Live Stream", icon: Activity },
  { id: "setup" as const, label: "Install SDK", icon: Code2 },
];

export function DashboardSidebar({ activeTab, onTabChange }: Props) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="fixed bottom-4 right-4 z-50 rounded-full bg-indigo-600 p-4 text-white shadow-lg lg:hidden"
      >
        {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>

      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 z-40 h-screen w-64 border-r border-zinc-800 bg-zinc-950 transition-transform lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex h-16 items-center gap-3 border-b border-zinc-800 px-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30">
              <Activity className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-white">
                Pulse Analytics
              </h1>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto p-4">
            <div className="space-y-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;

                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      onTabChange(tab.id);
                      setMobileOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? "bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-500/30"
                        : "text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200"
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Footer */}
          <div className="border-t border-zinc-800 p-4">
            <div className="text-xs text-zinc-500">
              Self-hosted Analytics Platform
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
