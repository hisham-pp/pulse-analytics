"use client";

import { useState } from "react";
import Image from "next/image";
import { CoreIconify } from "@/components/core/CoreIconify";
import {
  formatCountryName,
  resolveWebsiteIcon,
} from "@/components/core/iconMappings";

export { formatCountryName };

const ANDROID_PACKAGE_PREFIXES = [
  "com.android.",
  "com.google.android.",
  "com.sec.android.",
  "org.mozilla.",
];

function isFetchableDomain(domain: string): boolean {
  const clean = domain.trim().toLowerCase();
  if (
    !clean ||
    clean === "direct / none" ||
    clean === "unknown" ||
    clean === "localhost" ||
    !clean.includes(".")
  ) {
    return false;
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(clean)) {
    return false;
  }

  return !ANDROID_PACKAGE_PREFIXES.some((prefix) => clean.startsWith(prefix));
}

export function SiteFavicon({ domain }: { domain: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const mapped = resolveWebsiteIcon(domain);

  if (mapped) {
    return (
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-zinc-800/80">
        <CoreIconify icon={mapped.icon} color={mapped.color} size={15} />
      </span>
    );
  }

  const cleanDomain = domain.trim().replace(/^www\./i, "");
  const faviconUrl = isFetchableDomain(cleanDomain)
    ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(cleanDomain)}&sz=64`
    : null;

  if (!faviconUrl || failedSrc === faviconUrl) {
    return (
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-zinc-800/80">
        <CoreIconify category="website" value={domain} size={14} />
      </span>
    );
  }

  return (
    <span className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded bg-zinc-800/80">
      <Image
        src={faviconUrl}
        alt=""
        width={16}
        height={16}
        unoptimized
        onError={() => setFailedSrc(faviconUrl)}
        className="h-4 w-4 rounded-xs object-contain"
      />
    </span>
  );
}

export function CountryFlag({
  country,
  showName = true,
}: {
  country: string | null | undefined;
  showName?: boolean;
}) {
  const label = formatCountryName(country);

  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <CoreIconify category="country" value={country} size={16} />
      {showName && <span className="truncate">{label}</span>}
    </span>
  );
}

export function BrowserIcon({
  browser,
  showName = false,
}: {
  browser: string | null | undefined;
  showName?: boolean;
}) {
  const label = browser?.trim() || "Unknown";

  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <CoreIconify category="browser" value={label} size={16} />
      {showName && <span className="truncate">{label}</span>}
    </span>
  );
}

export function OsIcon({
  os,
  showName = false,
}: {
  os: string | null | undefined;
  showName?: boolean;
}) {
  const label = os?.trim() || "Unknown";

  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <CoreIconify category="os" value={label} size={16} />
      {showName && <span className="truncate">{label}</span>}
    </span>
  );
}

export function DeviceIcon({
  device,
  showName = false,
}: {
  device: string | null | undefined;
  showName?: boolean;
}) {
  const label = device?.trim() || "desktop";

  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <CoreIconify category="device" value={label} size={15} />
      {showName && <span className="truncate capitalize">{label}</span>}
    </span>
  );
}
