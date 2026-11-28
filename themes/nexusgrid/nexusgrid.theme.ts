// The nexusgrid theme — flat dark infrastructure design system for Nexusgrid NFiber.
import { defineTheme } from "@astryxdesign/core/theme";
import { nexusgridSettings } from "./nexusgrid.settings";

export const nexusgridTheme = defineTheme({
  extends: nexusgridSettings,
  name: "nexusgrid",
  motion: {
    tempo: 0.85,
    character: "crisp",
  },
  tokens: {
    "--font-family-body":
      'var(--font-geist-sans, "Geist Sans"), -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    "--font-family-heading":
      'var(--font-geist-sans, "Geist Sans"), -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    "--font-family-code":
      'var(--font-geist-mono, "Geist Mono"), "SF Mono", ui-monospace, Menlo, Consolas, monospace',
  },
  components: {
    code: {
      base: {
        fontVariantNumeric: "tabular-nums",
      },
    },
  },
});
