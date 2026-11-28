import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { ToastProvider } from "@/components/ui/ToastProvider";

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
      className={`dark ${GeistSans.variable} ${GeistMono.variable}`}
    >
      <body className="min-h-screen bg-zinc-950 font-sans text-zinc-50 selection:bg-emerald-500/20 selection:text-emerald-300">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
