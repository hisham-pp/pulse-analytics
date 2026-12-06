import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/site-config";

export const alt = `${siteConfig.name} — ${siteConfig.tagline}`;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          backgroundColor: "#060911",
          backgroundImage:
            "radial-gradient(circle at 20% 0%, rgba(99,102,241,0.28), transparent 55%), radial-gradient(circle at 90% 90%, rgba(34,211,238,0.16), transparent 50%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top Brand Row */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <div
              style={{
                width: "60px",
                height: "60px",
                borderRadius: "16px",
                background: "linear-gradient(135deg, #1e1b4b, #090d16)",
                border: "2px solid rgba(99, 102, 241, 0.5)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg width="38" height="38" viewBox="0 0 64 64" fill="none">
                <path
                  d="M12 34h10l5-14 8 24 6-16 4 6h7"
                  stroke="#22d3ee"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.02em" }}>
                Pulse Analytics
              </div>
              <div style={{ fontSize: "14px", color: "#94a3b8", letterSpacing: "0.14em", textTransform: "uppercase" }}>
                Telemetry Cloud
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              borderRadius: "9999px",
              border: "1px solid rgba(16, 185, 129, 0.35)",
              backgroundColor: "rgba(16, 185, 129, 0.12)",
              padding: "8px 18px",
              fontSize: "15px",
              fontWeight: 600,
              color: "#6ee7b7",
            }}
          >
            Real-Time Telemetry
          </div>
        </div>

        {/* Center Hero Headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "920px" }}>
          <div
            style={{
              fontSize: "56px",
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
              color: "#ffffff",
            }}
          >
            Behavioral Web &amp; App Telemetry Built for Modern Teams
          </div>
          <div style={{ fontSize: "24px", lineHeight: 1.4, color: "#94a3b8" }}>
            {siteConfig.description}
          </div>
        </div>

        {/* Bottom Feature Pills */}
        <div style={{ display: "flex", gap: "14px", flexWrap: "wrap" }}>
          {[
            "User Flow Diagrams",
            "Click Heatmaps",
            "Conversion Funnels",
            "Core Web Vitals",
            "Cohort Retention",
          ].map((pill) => (
            <div
              key={pill}
              style={{
                borderRadius: "12px",
                border: "1px solid rgba(148, 163, 184, 0.2)",
                backgroundColor: "rgba(15, 23, 42, 0.85)",
                padding: "10px 18px",
                fontSize: "16px",
                fontWeight: 600,
                color: "#c7d2fe",
              }}
            >
              {pill}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
