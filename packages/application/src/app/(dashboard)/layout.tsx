import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { attachRolesToApps } from "@/lib/supabase/apps";
import { DashboardLayoutClient } from "@/components/DashboardLayout";
import type { AnalyticsApp } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: rawApps } = await supabase
    .from("analytics_apps")
    .select("*")
    .order("created_at", { ascending: false });

  const apps = await attachRolesToApps(
    supabase,
    user.id,
    (rawApps ?? []) as AnalyticsApp[],
  );

  return (
    <DashboardLayoutClient
      apps={apps}
      userEmail={user.email ?? "User"}
    >
      {children}
    </DashboardLayoutClient>
  );
}
