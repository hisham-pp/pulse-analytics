import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardLayout } from "@/components/DashboardLayout";
import type { AnalyticsApp } from "@/lib/types";

export const dynamic = "force-dynamic";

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

  const { data: apps } = await supabase
    .from("analytics_apps")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <DashboardLayout
      apps={(apps ?? []) as AnalyticsApp[]}
      userEmail={user.email ?? "User"}
    >
      {children}
    </DashboardLayout>
  );
}
