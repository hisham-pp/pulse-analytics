"use client";

import { useState, type ReactNode } from "react";
import { CoreIcon } from "./CoreIcon";
import { CoreBox, type CoreBoxProps } from "./CoreLayout";
import { CoreText } from "./CoreTypography";

export function CoreAccordion({
  children,
  sx,
}: {
  children: ReactNode;
  sx?: CoreBoxProps["sx"];
}) {
  return (
    <CoreBox
      sx={[
        {
          border: "1px solid",
          borderColor: "divider",
          borderRadius: "8px",
          bgcolor: "background.paper",
          overflow: "hidden",
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      {children}
    </CoreBox>
  );
}

export function CoreAccordionItem({
  title,
  subtitle,
  defaultOpen = false,
  name,
  children,
}: {
  title: string;
  subtitle?: string;
  defaultOpen?: boolean;
  name?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <details
      className="pulse-accordion-item"
      open={open}
      onToggle={(e) => setOpen(e.currentTarget.open)}
      {...(name ? { name } : {})}
    >
      <summary className="pulse-accordion-summary">
        <span className="pulse-accordion-chevron" aria-hidden="true">
          <CoreIcon name="expandMore" size={18} />
        </span>
        <span className="pulse-accordion-heading">
          <CoreText
            variant="subtitle2"
            component="span"
            sx={{ display: "block" }}
          >
            {title}
          </CoreText>
          {subtitle ? (
            <CoreText
              variant="caption"
              tone="secondary"
              component="span"
              sx={{ display: "block", mt: 0.25 }}
            >
              {subtitle}
            </CoreText>
          ) : null}
        </span>
      </summary>
      <div className="pulse-accordion-body">{children}</div>
    </details>
  );
}
