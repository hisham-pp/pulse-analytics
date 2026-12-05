export const INTERACTIVE_SELECTOR =
  "a, button, input, select, textarea, label, option, summary, details, video[controls], audio[controls], [role='button'], [role='link'], [role='menuitem'], [role='tab'], [role='checkbox'], [role='radio'], [role='switch'], [role='option'], [role='combobox'], [contenteditable='true'], [tabindex]:not([tabindex='-1'])";

const DOWNLOAD_EXT_RE =
  /\.(pdf|zip|tar|gz|tgz|rar|7z|csv|xlsx?|docx?|pptx?|json|txt|exe|dmg|pkg|msi|apk)$/i;

export function getCssSelector(el: Element): string {
  const parts: string[] = [];
  let current: Element | null = el;
  let depth = 0;

  while (current && current.nodeType === 1 && depth < 4) {
    let part = current.tagName.toLowerCase();
    if (current.id) {
      part += `#${current.id}`;
      parts.unshift(part);
      break;
    }
    if (typeof current.className === "string" && current.className.trim()) {
      const classes = current.className
        .trim()
        .split(/\s+/)
        .filter((cls) => cls && !cls.includes(":"))
        .slice(0, 2)
        .join(".");
      if (classes) part += `.${classes}`;
    }
    parts.unshift(part);
    current = current.parentElement;
    depth += 1;
  }

  return parts.join(" > ").slice(0, 500);
}

export function getClickLabel(el: Element): string {
  const aria = el.getAttribute("aria-label") || el.getAttribute("title");
  if (aria && aria.trim()) return aria.trim().slice(0, 160);
  const text = (el as HTMLElement).innerText || el.textContent || "";
  return text.replace(/\s+/g, " ").trim().slice(0, 160);
}

export function parseQueryParams(
  searchParams: URLSearchParams,
): Record<string, string | string[]> {
  const result: Record<string, string | string[]> = {};
  let count = 0;

  searchParams.forEach((rawValue, rawKey) => {
    if (count >= 25) return;
    const key = rawKey.slice(0, 80);
    const value = rawValue.slice(0, 240);
    const existing = result[key];
    if (existing === undefined) {
      result[key] = value;
      count += 1;
    } else if (Array.isArray(existing)) {
      if (existing.length < 10) existing.push(value);
    } else {
      result[key] = [existing, value];
    }
  });

  return result;
}

export function getScrollPercent(): number {
  const doc = document.documentElement;
  const body = document.body;
  const scrollHeight = Math.max(
    doc?.scrollHeight || 0,
    body?.scrollHeight || 0,
    window.innerHeight || 1,
    1,
  );
  const viewportBottom = window.scrollY + (window.innerHeight || 0);
  const pct = Math.round((viewportBottom / scrollHeight) * 100);
  return Math.max(0, Math.min(100, pct));
}

export function classifyAnchorClick(anchor: HTMLAnchorElement): {
  kind: "download" | "outbound" | "internal";
  href: string;
  filename?: string;
  extension?: string;
  targetHost?: string;
  targetOrigin?: string;
  targetPath?: string;
  isExternal: boolean;
} | null {
  const rawHref = anchor.getAttribute("href");
  if (!rawHref || rawHref.startsWith("javascript:") || rawHref.startsWith("#")) {
    return null;
  }

  try {
    const resolved = new URL(rawHref, window.location.href);
    const isHttp =
      resolved.protocol === "http:" || resolved.protocol === "https:";
    const isExternal = isHttp && resolved.origin !== window.location.origin;
    const downloadAttr = anchor.getAttribute("download");
    const hasDownloadAttr = anchor.hasAttribute("download");
    const extMatch = resolved.pathname.match(DOWNLOAD_EXT_RE);

    if (hasDownloadAttr || (isHttp && extMatch)) {
      const safeHref =
        resolved.protocol === "blob:" || resolved.protocol === "data:"
          ? `${resolved.protocol}//${downloadAttr || "download"}`
          : resolved.href;
      const filename =
        (downloadAttr && downloadAttr.trim()) ||
        resolved.pathname.split("/").pop() ||
        "download";
      const extFromName = filename.includes(".")
        ? filename.split(".").pop()?.toLowerCase()
        : undefined;

      return {
        kind: "download",
        href: safeHref.slice(0, 1000),
        filename: filename.slice(0, 200),
        extension: (extMatch?.[1] || extFromName || "").toLowerCase() || undefined,
        targetHost: isHttp ? resolved.hostname : undefined,
        isExternal,
      };
    }

    if (isExternal) {
      return {
        kind: "outbound",
        href: resolved.href.slice(0, 1000),
        targetHost: resolved.hostname,
        targetOrigin: resolved.origin,
        targetPath: resolved.pathname,
        isExternal: true,
      };
    }

    return {
      kind: "internal",
      href: rawHref.slice(0, 1000),
      isExternal: false,
    };
  } catch {
    return null;
  }
}

export function getFormIdentifier(form: HTMLFormElement): string {
  const explicit =
    form.getAttribute("data-analytics-form") ||
    form.id ||
    form.getAttribute("name") ||
    form.getAttribute("aria-label");
  if (explicit && explicit.trim()) return explicit.trim().slice(0, 160);
  const action = form.getAttribute("action");
  if (action && action.trim()) {
    try {
      const url = new URL(action, window.location.href);
      return `form:${url.pathname}`.slice(0, 160);
    } catch {
      return `form:${action.trim()}`.slice(0, 160);
    }
  }
  return getCssSelector(form).slice(0, 160);
}

export function getFieldDescriptor(el: Element): string | null {
  if (
    !(
      el instanceof HTMLInputElement ||
      el instanceof HTMLTextAreaElement ||
      el instanceof HTMLSelectElement
    )
  ) {
    return null;
  }

  if (el instanceof HTMLInputElement) {
    if (el.type === "hidden" || el.type === "submit" || el.type === "button") {
      return null;
    }
    if (el.type === "password") {
      return el.name ? `password:${el.name.slice(0, 40)}` : "password_field";
    }
  }

  const label =
    el.getAttribute("name") ||
    el.id ||
    el.getAttribute("aria-label") ||
    (el instanceof HTMLInputElement ? el.type : el.tagName.toLowerCase());

  return label ? label.trim().slice(0, 80) : null;
}

export interface DeclarativeSpecialEvent {
  eventName: string;
  props: Record<string, unknown>;
  immediate: boolean;
  oncePerSession: boolean;
}

export function extractDeclarativeSpecialEvent(
  el: Element,
): DeclarativeSpecialEvent | null {
  const rawName = el.getAttribute("data-pulse-event");
  if (!rawName || !rawName.trim()) return null;

  const eventName = rawName.trim().slice(0, 160);
  const props: Record<string, unknown> = {};

  const rawPropsJson = el.getAttribute("data-pulse-props");
  if (rawPropsJson) {
    try {
      const parsed = JSON.parse(rawPropsJson) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        Object.assign(props, parsed);
      }
    } catch {
      // Ignore malformed JSON on data-pulse-props
    }
  }

  for (const attr of Array.from(el.attributes)) {
    if (!attr.name.startsWith("data-pulse-prop-")) continue;
    const propKey = attr.name.slice("data-pulse-prop-".length).trim();
    if (propKey) {
      props[propKey.slice(0, 80)] = attr.value.slice(0, 300);
    }
  }

  return {
    eventName,
    props,
    immediate: el.hasAttribute("data-pulse-immediate"),
    oncePerSession: el.hasAttribute("data-pulse-once"),
  };
}
