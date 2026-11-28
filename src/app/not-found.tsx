import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50">
      <PublicNavbar />
      <main className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
        <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1 font-mono text-xs text-zinc-400">
          404 · NOT FOUND
        </span>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-zinc-50">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          The requested Nexusgrid NFiber route does not exist or may have moved.
        </p>
        <div className="mt-6 flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Order NFiber</span>
          </Link>
          <Link
            href="/dashboard"
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
          >
            Customer Portal
          </Link>
        </div>
      </main>
    </div>
  );
}
