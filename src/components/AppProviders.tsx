"use client";

import React from "react";
import NextLink from "next/link";
import { LinkProvider, type LinkComponentType } from "@astryxdesign/core/Link";
import { Theme } from "@astryxdesign/core/theme";
import { defaultThemeSlug, themeModes, themes } from "@/astryx-themes";
import { ToastProvider } from "@/components/ui/ToastProvider";

const RouterLink = NextLink as unknown as LinkComponentType;

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <Theme
      theme={themes[defaultThemeSlug]}
      mode={themeModes[defaultThemeSlug] ?? "dark"}
    >
      <LinkProvider component={RouterLink}>
        <ToastProvider>{children}</ToastProvider>
      </LinkProvider>
    </Theme>
  );
}
