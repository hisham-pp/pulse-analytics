import type { Metadata } from "next";
import { AppThemeProvider } from "@/components/theme/AppThemeProvider";
import { StoreProvider } from "@/store/StoreProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pulse Analytics — Behavioral Web & App Telemetry",
  description:
    "Self-hosted multi-application behavioral analytics dashboard powered by Supabase and Next.js.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>
          <AppThemeProvider>{children}</AppThemeProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
