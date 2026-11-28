"use client";

import React from "react";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Token } from "@astryxdesign/core/Token";

type SemanticTone = "emerald" | "amber" | "rose" | "neutral";

const TONE_MAP: Record<
  SemanticTone,
  {
    tokenColor: "green" | "yellow" | "red" | "gray";
    dotVariant: "success" | "warning" | "error" | "neutral";
  }
> = {
  emerald: { tokenColor: "green", dotVariant: "success" },
  amber: { tokenColor: "yellow", dotVariant: "warning" },
  rose: { tokenColor: "red", dotVariant: "error" },
  neutral: { tokenColor: "gray", dotVariant: "neutral" },
};

export function resolveStatusBadge(rawStatus: string): {
  label: string;
  tone: SemanticTone;
} {
  const normalized = rawStatus.toLowerCase().trim();
  switch (normalized) {
    case "active":
      return { label: "Active", tone: "emerald" };
    case "online":
    case "up":
      return { label: "Online", tone: "emerald" };
    case "installed":
      return { label: "Installed", tone: "emerald" };
    case "pending":
      return { label: "Pending", tone: "amber" };
    case "pending_install":
      return { label: "Pending Install", tone: "amber" };
    case "coming_soon":
      return { label: "Coming Soon", tone: "amber" };
    case "suspended":
      return { label: "Suspended", tone: "rose" };
    case "offline":
    case "down":
    case "unreachable":
      return { label: "Offline", tone: "rose" };
    case "full":
      return { label: "At Capacity", tone: "rose" };
    default:
      return {
        label:
          rawStatus
            .replace(/_/g, " ")
            .replace(/\b\w/g, (c) => c.toUpperCase()) || "Unknown",
        tone: "neutral",
      };
  }
}

export function StatusBadge({
  status,
  customLabel,
}: {
  status: string;
  customLabel?: string;
}) {
  const { label, tone } = resolveStatusBadge(status);
  const { tokenColor, dotVariant } = TONE_MAP[tone];
  const displayLabel = customLabel ?? label;
  const isPulsing = status.toLowerCase().trim() === "online";

  return (
    <Token
      size="sm"
      color={tokenColor}
      label={displayLabel}
      icon={
        <StatusDot
          variant={dotVariant}
          label={displayLabel}
          isPulsing={isPulsing}
        />
      }
    />
  );
}
