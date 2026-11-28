import React from "react";

type Tone = "emerald" | "amber" | "rose" | "neutral";

const TONE_CLASSES: Record<Tone, { pill: string; dot: string }> = {
  emerald: {
    pill: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
    dot: "bg-emerald-400",
  },
  amber: {
    pill: "border-amber-500/20 bg-amber-500/10 text-amber-400",
    dot: "bg-amber-400",
  },
  rose: {
    pill: "border-rose-500/20 bg-rose-500/10 text-rose-400",
    dot: "bg-rose-400",
  },
  neutral: {
    pill: "border-zinc-700 bg-zinc-800 text-zinc-300",
    dot: "bg-zinc-400",
  },
};

export function resolveStatusBadge(rawStatus: string): { label: string; tone: Tone } {
  const normalized = rawStatus.toLowerCase().trim();
  switch (normalized) {
    case "active":
      return { label: "Active", tone: "emerald" };
    case "online":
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
        label: rawStatus.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) || "Unknown",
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
  const styles = TONE_CLASSES[tone];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5 ${styles.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} aria-hidden="true" />
      {customLabel ?? label}
    </span>
  );
}
