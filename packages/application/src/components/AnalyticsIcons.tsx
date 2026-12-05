"use client";

import { useState } from "react";
import Image from "next/image";
import { Compass, Globe } from "lucide-react";

const regionNames =
  typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function"
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;

const ANDROID_PACKAGE_PREFIXES = [
  "com.android.",
  "com.google.android.",
  "com.sec.android.",
  "org.mozilla.",
];

export function formatCountryName(country: string | null | undefined): string {
  const trimmed = country?.trim();
  if (!trimmed || trimmed.toLowerCase() === "unknown") {
    return "Unknown";
  }

  const upper = trimmed.toUpperCase();
  if (/^[A-Z]{2}$/.test(upper) && upper !== "XX" && upper !== "T1") {
    try {
      return regionNames?.of(upper) || upper;
    } catch {
      return upper;
    }
  }

  return trimmed;
}

function getIsoCountryCode(country: string | null | undefined): string | null {
  const trimmed = country?.trim();
  if (!trimmed) return null;
  const upper = trimmed.toUpperCase();
  if (/^[A-Z]{2}$/.test(upper) && upper !== "XX" && upper !== "T1") {
    return upper.toLowerCase();
  }
  return null;
}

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

export function SiteFavicon({
  domain,
  className = "h-4 w-4",
}: {
  domain: string;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const trimmed = domain.trim();

  if (trimmed === "Direct / None") {
    return (
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-zinc-800/80 text-zinc-400">
        <Compass className={className} />
      </span>
    );
  }

  const cleanDomain = trimmed.replace(/^www\./i, "");
  const faviconUrl = isFetchableDomain(cleanDomain)
    ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(cleanDomain)}&sz=64`
    : null;

  if (!faviconUrl || failedSrc === faviconUrl) {
    return (
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-zinc-800/80 text-zinc-400">
        <Globe className={className} />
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
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const code = getIsoCountryCode(country);
  const label = formatCountryName(country);
  const flagUrl = code ? `https://flagcdn.com/w40/${code}.png` : null;

  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      {flagUrl && failedSrc !== flagUrl ? (
        <Image
          src={flagUrl}
          alt=""
          width={20}
          height={14}
          unoptimized
          onError={() => setFailedSrc(flagUrl)}
          className="h-3.5 w-5 shrink-0 rounded-[2px] border border-zinc-700/60 object-cover"
        />
      ) : (
        <span className="flex h-3.5 w-5 shrink-0 items-center justify-center text-zinc-400">
          <Globe className="h-3.5 w-3.5" />
        </span>
      )}
      {showName && <span className="truncate">{label}</span>}
    </span>
  );
}
