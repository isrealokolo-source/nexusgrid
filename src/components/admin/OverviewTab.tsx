"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  Router,
  Users,
  Wrench,
} from "lucide-react";
import { formatDate } from "@/lib/format";
import type { AdminLocation, AdminRouter, AdminSubscriber } from "@/types/api";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { MarkInstalledModal } from "./MarkInstalledModal";

interface OverviewTabProps {
  subscribers: AdminSubscriber[];
  locations: AdminLocation[];
  routers: AdminRouter[];
  loading: boolean;
  onRefresh: () => Promise<void> | void;
  onJumpToPendingInstalls: () => void;
}

export function OverviewTab({
  subscribers,
  locations,
  routers,
  loading,
  onRefresh,
  onJumpToPendingInstalls,
}: OverviewTabProps) {
  const [installTarget, setInstallTarget] = useState<AdminSubscriber | null>(null);

  const stats = useMemo(() => {
    const activeSubs = subscribers.filter((s) => s.status === "active").length;
    const suspendedSubs = subscribers.filter((s) => s.status === "suspended").length;
    const pendingInstalls = subscribers.filter(
      (s) => s.install_status === "pending_install"
    );
    const activeLocations = locations.filter((l) => l.status === "active").length;
    const onlineRouters = routers.filter((r) => {
      const s = r.status.toLowerCase();
      return s === "online" || s === "active" || s === "up";
    }).length;

    return {
      totalSubs: subscribers.length,
      activeSubs,
      suspendedSubs,
      pendingInstallCount: pendingInstalls.length,
      recentPending: [...pendingInstalls]
        .sort((a, b) => b.id - a.id)
        .slice(0, 6),
      activeLocations,
      totalLocations: locations.length,
      onlineRouters,
      totalRouters: routers.length,
    };
  }, [subscribers, locations, routers]);

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading NOC overview">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Total Subscribers */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-zinc-400">Total Subscribers</p>
            <Users className="h-4 w-4 text-zinc-500" aria-hidden="true" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-zinc-50">
            {stats.totalSubs}
          </p>
          <div className="mt-2 flex items-center gap-3 text-xs">
            <span className="text-emerald-400">{stats.activeSubs} active</span>
            <span className="text-zinc-600">·</span>
            <span className="text-rose-400">{stats.suspendedSubs} suspended</span>
          </div>
        </div>

        {/* Card 2: Pending Installations (Clickable Shortcut) */}
        <button
          type="button"
          onClick={onJumpToPendingInstalls}
          className="group rounded-xl border border-zinc-800 bg-zinc-900 p-5 text-left transition-colors hover:border-amber-500/40 hover:bg-zinc-800/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-zinc-400">Pending Installations</p>
            <Clock className="h-4 w-4 text-amber-400" aria-hidden="true" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-amber-400">
            {stats.pendingInstallCount}
          </p>
          <div className="mt-2 flex items-center justify-between text-xs text-zinc-400 group-hover:text-zinc-200">
            <span>Open install queue</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </div>
        </button>

        {/* Card 3: Active Estates / Locations */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-zinc-400">Active Estates</p>
            <MapPin className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-zinc-50">
            {stats.activeLocations}
          </p>
          <p className="mt-2 text-xs text-zinc-400">
            of {stats.totalLocations} total registered locations
          </p>
        </div>

        {/* Card 4: Managed Routers */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-zinc-400">Managed Routers</p>
            <Router className="h-4 w-4 text-zinc-400" aria-hidden="true" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-zinc-50">
            {stats.onlineRouters}{" "}
            <span className="text-sm font-normal text-zinc-500">
              / {stats.totalRouters}
            </span>
          </p>
          <p className="mt-2 text-xs text-zinc-400">
            {stats.onlineRouters} online · {stats.totalRouters - stats.onlineRouters} other
          </p>
        </div>
      </div>

      {/* Recent Pending Installations Quick-Action List */}
      <section
        aria-labelledby="pending-installs-heading"
        className="rounded-xl border border-zinc-800 bg-zinc-900"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 px-5 py-4">
          <div>
            <h2 id="pending-installs-heading" className="text-sm font-semibold text-zinc-50">
              Recent Pending Installations
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Subscribers awaiting fiber drop and ONT serial provisioning.
            </p>
          </div>
          <button
            type="button"
            onClick={onJumpToPendingInstalls}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300"
          >
            <span>View full queue</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {stats.recentPending.length === 0 ? (
          <div className="p-8 text-center">
            <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-400" aria-hidden="true" />
            <p className="mt-2.5 text-sm font-medium text-zinc-200">
              All fiber installations are up to date
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              New subscriber orders awaiting field installation will appear here automatically.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-zinc-800">
            {stats.recentPending.map((sub) => (
              <li
                key={sub.id}
                className="flex flex-col justify-between gap-4 px-5 py-4 transition-colors hover:bg-zinc-800/40 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium text-zinc-50">{sub.full_name}</p>
                    <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5 font-mono text-xs text-emerald-400">
                      {sub.pppoe_username}
                    </span>
                    <StatusBadge status={sub.status} />
                  </div>
                  <p className="text-xs text-zinc-400">
                    <span className="text-zinc-300">{sub.location_name ?? "Unassigned Estate"}</span>
                    {sub.street_address ? ` · ${sub.street_address}` : ""}
                    {sub.plan_name ? ` · ${sub.plan_name}` : ""}
                  </p>
                  <p className="font-mono text-xs text-zinc-500">
                    {sub.phone} · Ordered {formatDate(sub.created_at)}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInstallTarget(sub)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
                  >
                    <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Mark Installed</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <MarkInstalledModal
        subscriber={installTarget}
        onClose={() => setInstallTarget(null)}
        onSuccess={onRefresh}
      />
    </div>
  );
}
