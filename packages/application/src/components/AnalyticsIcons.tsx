"use client";

import { useState } from "react";
import Image from "next/image";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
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

  const containerSx = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: 20,
    height: 20,
    borderRadius: 0.75,
    bgcolor: "rgba(255, 255, 255, 0.05)",
    flexShrink: 0,
    overflow: "hidden",
  } as const;

  if (mapped) {
    return (
      <Box component="span" sx={containerSx}>
        <CoreIconify icon={mapped.icon} color={mapped.color} size={15} />
      </Box>
    );
  }

  const cleanDomain = domain.trim().replace(/^www\./i, "");
  const faviconUrl = isFetchableDomain(cleanDomain)
    ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(cleanDomain)}&sz=64`
    : null;

  if (!faviconUrl || failedSrc === faviconUrl) {
    return (
      <Box component="span" sx={containerSx}>
        <CoreIconify category="website" value={domain} size={14} />
      </Box>
    );
  }

  return (
    <Box component="span" sx={containerSx}>
      <Image
        src={faviconUrl}
        alt=""
        width={16}
        height={16}
        unoptimized
        onError={() => setFailedSrc(faviconUrl)}
        style={{ width: 16, height: 16, objectFit: "contain" }}
      />
    </Box>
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
    <Stack
      direction="row"
      spacing={1}
      sx={{ alignItems: "center", minWidth: 0, display: "inline-flex" }}
    >
      <CoreIconify category="country" value={country} size={16} />
      {showName && (
        <Typography variant="inherit" noWrap>
          {label}
        </Typography>
      )}
    </Stack>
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
    <Stack
      direction="row"
      spacing={1}
      sx={{ alignItems: "center", minWidth: 0, display: "inline-flex" }}
    >
      <CoreIconify category="browser" value={label} size={16} />
      {showName && (
        <Typography variant="inherit" noWrap>
          {label}
        </Typography>
      )}
    </Stack>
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
    <Stack
      direction="row"
      spacing={1}
      sx={{ alignItems: "center", minWidth: 0, display: "inline-flex" }}
    >
      <CoreIconify category="os" value={label} size={16} />
      {showName && (
        <Typography variant="inherit" noWrap>
          {label}
        </Typography>
      )}
    </Stack>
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
    <Stack
      direction="row"
      spacing={1}
      sx={{ alignItems: "center", minWidth: 0, display: "inline-flex" }}
    >
      <CoreIconify category="device" value={label} size={15} />
      {showName && (
        <Typography variant="inherit" noWrap sx={{ textTransform: "capitalize" }}>
          {label}
        </Typography>
      )}
    </Stack>
  );
}
