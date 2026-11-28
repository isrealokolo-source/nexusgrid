"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";

export function PublicNavbar() {
  const pathname = usePathname();
  const isDashboard = pathname === "/dashboard";

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800 bg-zinc-950">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="group inline-flex items-center gap-2.5 rounded-md py-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-500"
        >
          <span
            className="h-2.5 w-2.5 rounded-full bg-emerald-500"
            aria-hidden="true"
          />
          <span className="text-sm font-semibold tracking-tight text-zinc-50 sm:text-base">
            Nexusgrid{" "}
            <span className="font-mono font-medium text-zinc-300">NFiber</span>
          </span>
        </Link>

        <nav aria-label="Primary navigation" className="flex items-center gap-3 sm:gap-5">
          <Link
            href="/admin"
            className="rounded-md px-2 py-1.5 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500"
          >
            Admin
          </Link>

          <Link
            href="/dashboard"
            aria-current={isDashboard ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 sm:text-sm ${
              isDashboard
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                : "border-zinc-800 bg-zinc-900 text-zinc-50 hover:bg-zinc-800"
            }`}
          >
            <span>Customer Portal</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
          </Link>
        </nav>
      </div>
    </header>
  );
}
