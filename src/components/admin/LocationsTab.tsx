"use client";

import React, { useId, useMemo, useState } from "react";
import { Loader2, MapPin, Plus } from "lucide-react";
import { adminApi } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { AdminLocation, AdminRouter, LocationStatus } from "@/types/api";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastProvider";

interface LocationsTabProps {
  locations: AdminLocation[];
  routers: AdminRouter[];
  loading: boolean;
  onRefresh: () => Promise<void> | void;
}

export function LocationsTab({
  locations,
  routers,
  loading,
  onRefresh,
}: LocationsTabProps) {
  const toast = useToast();
  const captionId = useId();

  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [city, setCity] = useState("Abuja");
  const [routerIdStr, setRouterIdStr] = useState<string>("");
  const [status, setStatus] = useState<LocationStatus>("active");
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const routerMap = useMemo(() => {
    const map = new Map<number, AdminRouter>();
    for (const r of routers) {
      map.set(r.id, r);
    }
    return map;
  }, [routers]);

  const resetForm = () => {
    setName("");
    setCity("Abuja");
    setRouterIdStr("");
    setStatus("active");
    setFormError(null);
  };

  const handleCreateLocation = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (creating) return;

    if (!name.trim()) {
      setFormError("Enter the estate or coverage zone name.");
      return;
    }
    if (!city.trim()) {
      setFormError("Enter the city name.");
      return;
    }

    setCreating(true);
    setFormError(null);
    try {
      await adminApi.createLocation({
        name: name.trim(),
        city: city.trim(),
        router_id: routerIdStr ? Number(routerIdStr) : null,
        status,
      });
      setAddOpen(false);
      resetForm();
      toast.success("Location added", `${name.trim()} has been added to NFiber coverage.`);
      await onRefresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to create location.";
      setFormError(msg);
    } finally {
      setCreating(false);
    }
  };

  const handleStatusChange = async (loc: AdminLocation, nextStatus: LocationStatus) => {
    if (loc.status === nextStatus || updatingId !== null) return;
    setUpdatingId(loc.id);
    try {
      await adminApi.updateLocation(loc.id, { status: nextStatus });
      toast.success(
        "Location status updated",
        `${loc.name} is now set to ${nextStatus.replace("_", " ")}.`
      );
      await onRefresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not update location status.";
      toast.error("Status update failed", msg);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-zinc-50">
            Estates &amp; Coverage Locations
          </h2>
          <p className="text-xs text-zinc-400">
            Control public checkout availability and MikroTik NAS assignment per estate.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setAddOpen(true);
          }}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400 sm:text-sm"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Location</span>
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
        {loading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : locations.length === 0 ? (
          <div className="p-10 text-center">
            <MapPin className="mx-auto h-8 w-8 text-zinc-500" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-zinc-200">
              No coverage locations configured
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              Add your first Abuja estate to make it selectable on the public NFiber checkout.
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
                Estates and coverage locations
              </caption>
              <thead className="border-b border-zinc-800 bg-zinc-950 text-xs font-medium uppercase tracking-wider text-zinc-400">
                <tr>
                  <th scope="col" className="border-b border-zinc-800 px-4 py-3">
                    Estate Name
                  </th>
                  <th scope="col" className="border-b border-zinc-800 px-4 py-3">
                    City
                  </th>
                  <th scope="col" className="border-b border-zinc-800 px-4 py-3">
                    Assigned Router
                  </th>
                  <th scope="col" className="border-b border-zinc-800 px-4 py-3">
                    Current Badge
                  </th>
                  <th scope="col" className="border-b border-zinc-800 px-4 py-3">
                    Created
                  </th>
                  <th scope="col" className="border-b border-zinc-800 px-4 py-3 text-right">
                    Status Control
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {locations.map((loc) => {
                  const assignedRouter =
                    loc.router_id !== null ? routerMap.get(loc.router_id) : undefined;
                  const isUpdating = updatingId === loc.id;

                  return (
                    <tr key={loc.id} className="transition-colors hover:bg-zinc-800/40">
                      <th scope="row" className="px-4 py-3.5 text-left font-medium text-zinc-50">
                        {loc.name}
                      </th>

                      <td data-col-label="City" className="px-4 py-3.5 text-zinc-300">
                        {loc.city}
                      </td>

                      <td data-col-label="Assigned Router" className="px-4 py-3.5">
                        {loc.router_name || assignedRouter ? (
                          <div>
                            <p className="text-sm text-zinc-200">
                              {loc.router_name ?? assignedRouter?.name}
                            </p>
                            {assignedRouter ? (
                              <p className="font-mono text-xs text-zinc-400">
                                {assignedRouter.ip_address}
                              </p>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-xs text-zinc-500">Unassigned</span>
                        )}
                      </td>

                      <td data-col-label="Current Status" className="px-4 py-3.5">
                        <StatusBadge status={loc.status} />
                      </td>

                      <td
                        data-col-label="Created"
                        className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-zinc-400"
                      >
                        {formatDate(loc.created_at)}
                      </td>

                      <td data-col-label="Change Status" className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {isUpdating ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin text-zinc-400"
                              aria-hidden="true"
                            />
                          ) : null}
                          <select
                            aria-label={`Coverage status for ${loc.name}`}
                            value={loc.status}
                            disabled={isUpdating}
                            onChange={(e) =>
                              void handleStatusChange(loc, e.target.value as LocationStatus)
                            }
                            className="min-h-[34px] rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-100 transition-colors hover:border-zinc-700 focus:border-zinc-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <option value="active">Active</option>
                            <option value="coming_soon">Coming Soon</option>
                            <option value="full">Full (At Capacity)</option>
                          </select>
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

      {/* Add Location Modal */}
      <Modal
        open={addOpen}
        onClose={() => {
          if (!creating) setAddOpen(false);
        }}
        title="Add Estate / Coverage Location"
        description="Register a new residential estate or commercial district in Abuja."
        maxWidthClass="max-w-md"
        preventClose={creating}
      >
        <form method="post" onSubmit={(e) => void handleCreateLocation(e)} className="space-y-4">
          {formError ? (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300"
            >
              {formError}
            </div>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="loc-name" className="text-sm font-medium text-zinc-200">
              Estate Name <span aria-hidden="true" className="text-rose-400">*</span>
            </label>
            <input
              id="loc-name"
              name="name"
              type="text"
              autoFocus
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Brains & Hammers City, Life Camp"
              className="ng-input min-h-[42px] w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-base text-zinc-50 placeholder:text-zinc-500 focus:border-zinc-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 sm:text-sm"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="loc-city" className="text-sm font-medium text-zinc-200">
              City <span aria-hidden="true" className="text-rose-400">*</span>
            </label>
            <input
              id="loc-city"
              name="city"
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Abuja"
              className="ng-input min-h-[42px] w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-base text-zinc-50 placeholder:text-zinc-500 focus:border-zinc-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 sm:text-sm"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="loc-router" className="text-sm font-medium text-zinc-200">
              Assigned MikroTik Router
            </label>
            <select
              id="loc-router"
              name="router_id"
              value={routerIdStr}
              onChange={(e) => setRouterIdStr(e.target.value)}
              className="min-h-[42px] w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-base text-zinc-50 focus:border-zinc-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 sm:text-sm"
            >
              <option value="">Unassigned (Select later)</option>
              {routers.map((r) => (
                <option key={r.id} value={String(r.id)}>
                  {r.name} ({r.ip_address})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="loc-status" className="text-sm font-medium text-zinc-200">
              Initial Availability Status
            </label>
            <select
              id="loc-status"
              name="status"
              value={status}
              onChange={(e) => setStatus(e.target.value as LocationStatus)}
              className="min-h-[42px] w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-base text-zinc-50 focus:border-zinc-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 sm:text-sm"
            >
              <option value="active">Active (Open for signups)</option>
              <option value="coming_soon">Coming Soon</option>
              <option value="full">Full (At Capacity)</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-zinc-800 pt-4">
            <button
              type="button"
              disabled={creating}
              onClick={() => setAddOpen(false)}
              className="min-h-[40px] rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800 hover:text-zinc-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {creating ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              <span>Create Location</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
