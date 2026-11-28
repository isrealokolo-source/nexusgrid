import "./layers.css";
import "./globals.css";

import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { AppProviders } from "@/components/AppProviders";

export const metadata: Metadata = {
  title: {
    default: "Nexusgrid NFiber — High-Speed Fiber & Wireless ISP in Abuja",
    template: "%s | Nexusgrid NFiber",
  },
  description:
    "Nexusgrid NFiber customer subscription checkout, self-service billing portal, and NOC operations dashboard for Abuja, Nigeria.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`dark ${GeistSans.variable} ${GeistMono.variable}`}
    >
      <body className="min-h-screen font-sans">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
