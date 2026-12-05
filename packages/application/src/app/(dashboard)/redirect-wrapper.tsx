"use client";

import { redirect } from "next/navigation";

export function DashboardRedirect() {
  redirect("/overview");
}
