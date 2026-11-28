"use client";

import React, { useId, useMemo, useState } from "react";
import {
  Loader2,
  PauseCircle,
  PlayCircle,
  Search,
  Unplug,
  Users,
  Wrench,
} from "lucide-react";
import { adminApi } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { AdminRole, AdminSubscriber } from "@/types/api";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { CopyButton } from "@/components/ui/CopyButton";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastProvider";
import { MarkInstalledModal } from "./MarkInstalledModal";

export type SubscriberFilter = "all" | "pending_install" | "active" | "suspended";

interface SubscribersTabProps {
  subscribers: AdminSubscriber[];
  loading: boolean;
  adminRole: AdminRole;
  filter: SubscriberFilter;
  onFilterChange: (filter: SubscriberFilter) => void;
  onRefresh: () => Promise<void> | void;
}

export function SubscribersTab({
  subscribers,
  loading,
  adminRole,
  filter,
  onFilterChange,
  onRefresh,
}: SubscribersTabProps) {
  const toast = useToast();
  const captionId = useId();

  const [query, setQuery] = useState("");
  const [installTarget, setInstallTarget] = useState<AdminSubscriber | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<AdminSubscriber | null>(null);
  const [kickTarget, setKickTarget] = useState<AdminSubscriber | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [modalLoading, setModalLoading] = useState(false);

  const canManageBillingStatus = adminRole !== "field_tech";

  const counts = useMemo(
    () => ({
      all: subscribers.length,
      pending_install: subscribers.filter((s) => s.install_status === "pending_install")
        .length,
      active: subscribers.filter((s) => s.status === "active").length,
      suspended: subscribers.filter((s) => s.status === "suspended").length,
    }),
    [subscribers]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return subscribers.filter((sub) => {
      if (filter === "pending_install" && sub.install_status !== "pending_install") {
        return false;
      }
      if (filter === "active" && sub.status !== "active") {
        return false;
      }
      if (filter === "suspended" && sub.status !== "suspended") {
        return false;
      }

      if (!q) return true;
      return (
        sub.full_name.toLowerCase().includes(q) ||
        sub.email.toLowerCase().includes(q) ||
        sub.phone.toLowerCase().includes(q) ||
        sub.pppoe_username.toLowerCase().includes(q) ||
        (sub.street_address ?? "").toLowerCase().includes(q) ||
        (sub.ont_serial ?? "").toLowerCase().includes(q) ||
        (sub.location_name ?? "").toLowerCase().includes(q)
      );
    });
  }, [subscribers, filter, query]);

  const handleConfirmSuspend = async () => {
    if (!suspendTarget || modalLoading) return;
    const target = suspendTarget;
    setModalLoading(true);
    try {
      const res = await adminApi.suspendSubscriber(target.id);
      setSuspendTarget(null);
      toast.success(
        res.message || `Suspended ${target.full_name}`,
        res.coa_sent
          ? "RADIUS CoA disconnect packet sent to router."
          : "Account suspended (no active CoA session disconnected)."
      );
      await onRefresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not suspend subscriber.";
      setSuspendTarget(null);
      toast.error("Suspend failed", msg);
    } finally {
      setModalLoading(false);
    }
  };

  const handleReactivate = async (sub: AdminSubscriber) => {
    if (actionLoadingId !== null) return;
    setActionLoadingId(sub.id);
    try {
      const res = await adminApi.reactivateSubscriber(sub.id);
      toast.success(
        res.message || `Reactivated ${sub.full_name}`,
        res.coa_sent
          ? "RADIUS CoA update transmitted."
          : "Subscriber PPPoE access re-enabled."
      );
      await onRefresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not reactivate subscriber.";
      toast.error("Reactivation failed", msg);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleConfirmKick = async () => {
    if (!kickTarget || modalLoading) return;
    const target = kickTarget;
    setModalLoading(true);
    try {
      const res = await adminApi.kickSubscriber(target.id);
      setKickTarget(null);
      toast.success(
        res.message || `Session kicked for ${target.pppoe_username}`,
        res.coa_sent
          ? "RADIUS CoA disconnect acknowledged by NAS."
          : "CoA not sent (no active PPPoE session detected)."
      );
      await onRefresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not kick PPPoE session.";
      setKickTarget(null);
      toast.error("Kick session failed", msg);
    } finally {
      setModalLoading(false);
    }
  };

  const pills: Array<{ id: SubscriberFilter; label: string; count: number }> = [
    { id: "all", label: "All", count: counts.all },
    { id: "pending_install", label: "Pending Install", count: counts.pending_install },
    { id: "active", label: "Active", count: counts.active },
    { id: "suspended", label: "Suspended", count: counts.suspended },
  ];

  return (
    <div className="space-y-4">
      {/* Search & Filter Bar */}
      <search className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-4 lg:flex-row lg:items-center">
        <div className="relative w-full lg:max-w-md">
          <label htmlFor="subscriber-search" className="visually-hidden">
            Search subscribers
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
            aria-hidden="true"
          />
          <input
            id="subscriber-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            spellCheck={false}
            autoCorrect="off"
            placeholder="Search name, email, phone, PPPoE, address, or ONT serial..."
            className="min-h-[40px] w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 pl-10 pr-3.5 text-base text-zinc-50 placeholder:text-zinc-500 focus:border-zinc-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 sm:text-sm"
          />
        </div>

        <div
          role="group"
          aria-label="Filter subscribers by status"
          className="flex flex-wrap items-center gap-1.5"
        >
          {pills.map((pill) => {
            const active = filter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                aria-pressed={active}
                onClick={() => onFilterChange(pill.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 ${
                  active
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                    : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
                }`}
              >
                <span>{pill.label}</span>
                <span className="font-mono text-[11px] opacity-80">{pill.count}</span>
              </button>
            );
          })}
        </div>
      </search>

      {/* Subscribers Data Table */}
      <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
        {loading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center">
            <Users className="mx-auto h-8 w-8 text-zinc-500" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-zinc-200">
              {subscribers.length === 0
                ? "No subscribers registered yet"
                : "No subscribers match your current filter"}
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              {subscribers.length === 0
                ? "New customer signups from the public checkout will populate here."
                : "Try clearing your search query or switching status tabs."}
            </p>
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby={captionId}
            className="table-wrapper"
          >
            <table className="ng-table text-left text-sm">
              <caption id={captionId} className="visually-hidden">
                NFiber Subscribers and Installation Queue
              </caption>
              <thead className="border-b border-zinc-800 bg-zinc-950 text-xs font-medium uppercase tracking-wider text-zinc-400">
                <tr>
                  <th scope="col" className="border-b border-zinc-800 px-4 py-3">
                    Subscriber
                  </th>
                  <th scope="col" className="border-b border-zinc-800 px-4 py-3">
                    PPPoE Username
                  </th>
                  <th scope="col" className="border-b border-zinc-800 px-4 py-3">
                    Plan
                  </th>
                  <th scope="col" className="border-b border-zinc-800 px-4 py-3">
                    Estate &amp; Address
                  </th>
                  <th scope="col" className="border-b border-zinc-800 px-4 py-3">
                    Account
                  </th>
                  <th scope="col" className="border-b border-zinc-800 px-4 py-3">
                    Install &amp; ONT
                  </th>
                  <th scope="col" className="border-b border-zinc-800 px-4 py-3">
                    Next Billing
                  </th>
                  <th scope="col" className="border-b border-zinc-800 px-4 py-3 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {filtered.map((sub) => {
                  const isRowBusy = actionLoadingId === sub.id;

                  return (
                    <tr
                      key={sub.id}
                      className="transition-colors hover:bg-zinc-800/40"
                    >
                      <th scope="row" className="px-4 py-3.5 text-left font-normal">
                        <p className="font-medium text-zinc-50">{sub.full_name}</p>
                        <p className="mt-0.5 text-xs text-zinc-400">{sub.email}</p>
                        <p className="font-mono text-xs text-zinc-500">{sub.phone}</p>
                      </th>

                      <td data-col-label="PPPoE" className="px-4 py-3.5">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5 font-mono text-xs text-emerald-400">
                            {sub.pppoe_username}
                          </span>
                          <CopyButton
                            value={sub.pppoe_username}
                            label="Copy"
                            className="!px-2 !py-1"
                            onCopied={() =>
                              toast.info("Copied", `${sub.pppoe_username} copied.`)
                            }
                          />
                        </div>
                      </td>

                      <td data-col-label="Plan" className="px-4 py-3.5 text-zinc-200">
                        {sub.plan_name ?? "—"}
                      </td>

                      <td data-col-label="Estate & Address" className="max-w-[220px] px-4 py-3.5">
                        <p className="truncate font-medium text-zinc-200">
                          {sub.location_name ?? "—"}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-zinc-400">
                          {sub.street_address ?? "—"}
                        </p>
                      </td>

                      <td data-col-label="Account Status" className="px-4 py-3.5">
                        <StatusBadge status={sub.status} />
                      </td>

                      <td data-col-label="Install & ONT" className="px-4 py-3.5">
                        <div className="flex flex-col items-end gap-1 sm:items-start">
                          <StatusBadge status={sub.install_status} />
                          {sub.ont_serial ? (
                            <span className="font-mono text-xs text-zinc-400">
                              ONT: {sub.ont_serial}
                            </span>
                          ) : null}
                        </div>
                      </td>

                      <td
                        data-col-label="Next Billing"
                        className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-zinc-300"
                      >
                        {formatDate(sub.next_billing_date)}
                      </td>

                      <td data-col-label="Actions" className="px-4 py-3.5 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          {sub.install_status === "pending_install" ? (
                            <button
                              type="button"
                              onClick={() => setInstallTarget(sub)}
                              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
                            >
                              <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Mark Installed</span>
                            </button>
                          ) : null}

                          {canManageBillingStatus && sub.status === "active" ? (
                            <button
                              type="button"
                              onClick={() => setSuspendTarget(sub)}
                              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-400 transition-colors hover:bg-rose-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-400"
                            >
                              <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Suspend</span>
                            </button>
                          ) : null}

                          {canManageBillingStatus && sub.status === "suspended" ? (
                            <button
                              type="button"
                              disabled={isRowBusy}
                              onClick={() => void handleReactivate(sub)}
                              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-400 transition-colors hover:bg-emerald-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {isRowBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                              ) : (
                                <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              <span>Reactivate</span>
                            </button>
                          ) : null}

                          <button
                            type="button"
                            title="Kick PPPoE Session (RADIUS CoA)"
                            aria-label={`Kick PPPoE session for ${sub.full_name}`}
                            onClick={() => setKickTarget(sub)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-800 bg-zinc-950 text-zinc-400 transition-colors hover:border-amber-500/40 hover:bg-amber-500/10 hover:text-amber-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400"
                          >
                            <Unplug className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      <MarkInstalledModal
        subscriber={installTarget}
        onClose={() => setInstallTarget(null)}
        onSuccess={onRefresh}
      />

      <ConfirmModal
        open={Boolean(suspendTarget)}
        onClose={() => {
          if (!modalLoading) setSuspendTarget(null);
        }}
        onConfirm={handleConfirmSuspend}
        title="Suspend Subscriber Service?"
        description={
          suspendTarget
            ? `This will immediately suspend ${suspendTarget.full_name} (${suspendTarget.pppoe_username}) and dispatch a RADIUS CoA disconnect to terminate their active PPPoE session.`
            : ""
        }
        confirmLabel="Suspend Subscriber"
        variant="destructive"
        loading={modalLoading}
      />

      <ConfirmModal
        open={Boolean(kickTarget)}
        onClose={() => {
          if (!modalLoading) setKickTarget(null);
        }}
        onConfirm={handleConfirmKick}
        title="Kick Active PPPoE Session?"
        description={
          kickTarget
            ? `Send a RADIUS CoA disconnect packet for ${kickTarget.pppoe_username} (${kickTarget.full_name})? Their CPE/ONT will immediately reconnect and re-authenticate with updated attributes.`
            : ""
        }
        confirmLabel="Kick Session"
        variant="warning"
        loading={modalLoading}
      />
    </div>
  );
}
