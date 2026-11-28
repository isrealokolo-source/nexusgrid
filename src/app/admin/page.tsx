"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import {
  ADMIN_UNAUTH_EVENT,
  adminApi,
  clearAdminToken,
  getAdminToken,
} from "@/lib/api";
import type {
  AdminLocation,
  AdminProfile,
  AdminRouter,
  AdminSubscriber,
} from "@/types/api";
import { AdminLoginCard } from "@/components/admin/AdminLoginCard";
import { AdminSidebar, type AdminTab } from "@/components/admin/AdminSidebar";
import { LocationsTab } from "@/components/admin/LocationsTab";
import { OverviewTab } from "@/components/admin/OverviewTab";
import { RoutersTab } from "@/components/admin/RoutersTab";
import {
  SubscribersTab,
  type SubscriberFilter,
} from "@/components/admin/SubscribersTab";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/ToastProvider";

export default function AdminPortalPage() {
  const toast = useToast();

  const [authChecking, setAuthChecking] = useState<boolean>(true);
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [subscriberFilter, setSubscriberFilter] = useState<SubscriberFilter>("all");

  const [subscribers, setSubscribers] = useState<AdminSubscriber[]>([]);
  const [locations, setLocations] = useState<AdminLocation[]>([]);
  const [routers, setRouters] = useState<AdminRouter[]>([]);
  const [dataLoading, setDataLoading] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const loadOperationalData = useCallback(async (isSilent = false) => {
    if (isSilent) {
      setRefreshing(true);
    } else {
      setDataLoading(true);
    }
    setDataError(null);

    try {
      const [subs, locs, rtrs] = await Promise.all([
        adminApi.getSubscribers(),
        adminApi.getLocations(),
        adminApi.getRouters(),
      ]);
      setSubscribers(Array.isArray(subs) ? subs : []);
      setLocations(Array.isArray(locs) ? locs : []);
      setRouters(Array.isArray(rtrs) ? rtrs : []);
    } catch (err) {
      if (getAdminToken()) {
        setDataError(
          err instanceof Error
            ? err.message
            : "Failed to load NOC operational telemetry."
        );
      }
    } finally {
      setDataLoading(false);
      setRefreshing(false);
    }
  }, []);

  const verifyAdminSession = useCallback(async () => {
    const token = getAdminToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }

    setAuthChecking(true);
    setSessionError(null);
    try {
      const me = await adminApi.getMe();
      setAdmin(me);
      await loadOperationalData(false);
    } catch (err) {
      if (getAdminToken()) {
        setSessionError(
          err instanceof Error ? err.message : "Unable to verify NOC session."
        );
      } else {
        setAdmin(null);
      }
    } finally {
      setAuthChecking(false);
    }
  }, [loadOperationalData]);

  useEffect(() => {
    void verifyAdminSession();
  }, [verifyAdminSession]);

  useEffect(() => {
    const onUnauthorized = () => {
      setAdmin(null);
      setSessionError(null);
      setAuthChecking(false);
    };
    window.addEventListener(ADMIN_UNAUTH_EVENT, onUnauthorized);
    return () => window.removeEventListener(ADMIN_UNAUTH_EVENT, onUnauthorized);
  }, []);

  const handleAuthenticated = async (profile: AdminProfile) => {
    setAdmin(profile);
    await loadOperationalData(false);
  };

  const handleLogout = () => {
    clearAdminToken();
    setAdmin(null);
    setSubscribers([]);
    setLocations([]);
    setRouters([]);
    toast.info("Signed out", "NOC session closed.");
  };

  const pendingInstallCount = useMemo(
    () => subscribers.filter((s) => s.install_status === "pending_install").length,
    [subscribers]
  );

  if (authChecking) {
    return (
      <div className="min-h-screen bg-zinc-950 p-6 lg:pl-72">
        <div className="mx-auto max-w-6xl space-y-6 pt-6">
          <Skeleton className="h-8 w-56" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-32 w-full rounded-xl" />
          </div>
          <Skeleton className="h-80 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (sessionError && !admin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4">
        <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-900 p-6 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-rose-400" aria-hidden="true" />
          <h1 className="mt-3 text-base font-semibold text-zinc-50">
            NOC Connection Error
          </h1>
          <p className="mt-1.5 text-xs text-zinc-400">{sessionError}</p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void verifyAdminSession()}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
            >
              Reset Session
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!admin) {
    return <AdminLoginCard onAuthenticated={(me) => void handleAuthenticated(me)} />;
  }

  const tabMeta: Record<AdminTab, { title: string; subtitle: string }> = {
    overview: {
      title: "NOC Operations Overview",
      subtitle: "Real-time subscriber counts, installation queue, and Abuja estate status.",
    },
    subscribers: {
      title: "Subscribers & Install Queue",
      subtitle: "Provision ONTs, manage billing states, and dispatch RADIUS CoA session kicks.",
    },
    locations: {
      title: "Locations & Estates",
      subtitle: "Manage fiber coverage estates across Abuja and bind MikroTik edge routers.",
    },
    routers: {
      title: "MikroTik Routers",
      subtitle: "Configure RouterOS v7 NAS appliances, RADIUS secrets, and API endpoints.",
    },
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50">
      <AdminSidebar
        admin={admin}
        activeTab={activeTab}
        pendingInstallCount={pendingInstallCount}
        onSelectTab={(tab) => setActiveTab(tab)}
        onLogout={handleLogout}
      />

      <div className="lg:pl-64">
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* Page Header */}
          <div className="mb-6 flex flex-col justify-between gap-4 border-b border-zinc-800 pb-5 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">
                {tabMeta[activeTab].title}
              </h1>
              <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
                {tabMeta[activeTab].subtitle}
              </p>
            </div>

            <button
              type="button"
              disabled={refreshing || dataLoading}
              onClick={() => void loadOperationalData(true)}
              className="inline-flex min-h-[38px] items-center justify-center gap-2 self-start rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-800 hover:text-zinc-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 disabled:opacity-50 sm:self-auto"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>Refresh Data</span>
            </button>
          </div>

          {dataError ? (
            <div
              role="alert"
              className="mb-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-2.5 text-xs text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                <span>{dataError}</span>
              </div>
              <button
                type="button"
                onClick={() => void loadOperationalData(false)}
                className="rounded-lg border border-rose-500/30 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-50 hover:bg-zinc-800"
              >
                Retry Fetch
              </button>
            </div>
          ) : null}

          {activeTab === "overview" ? (
            <OverviewTab
              subscribers={subscribers}
              locations={locations}
              routers={routers}
              loading={dataLoading}
              onRefresh={() => loadOperationalData(true)}
              onJumpToPendingInstalls={() => {
                setSubscriberFilter("pending_install");
                setActiveTab("subscribers");
              }}
            />
          ) : null}

          {activeTab === "subscribers" ? (
            <SubscribersTab
              subscribers={subscribers}
              loading={dataLoading}
              adminRole={admin.role}
              filter={subscriberFilter}
              onFilterChange={setSubscriberFilter}
              onRefresh={() => loadOperationalData(true)}
            />
          ) : null}

          {activeTab === "locations" ? (
            <LocationsTab
              locations={locations}
              routers={routers}
              loading={dataLoading}
              onRefresh={() => loadOperationalData(true)}
            />
          ) : null}

          {activeTab === "routers" ? (
            <RoutersTab
              routers={routers}
              loading={dataLoading}
              onRefresh={() => loadOperationalData(true)}
            />
          ) : null}
        </main>
      </div>
    </div>
  );
}
