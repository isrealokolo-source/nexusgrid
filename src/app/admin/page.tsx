"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { AppShell } from "@astryxdesign/core/AppShell";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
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
import { useToast } from "@/components/ui/ToastProvider";

export default function AdminPortalPage() {
  const toast = useToast();

  const [authChecking, setAuthChecking] = useState<boolean>(true);
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [subscriberFilter, setSubscriberFilter] =
    useState<SubscriberFilter>("all");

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
    () =>
      subscribers.filter((s) => s.install_status === "pending_install").length,
    [subscribers]
  );

  if (authChecking) {
    return (
      <AppShell variant="section" height="fill" contentPadding={6}>
        <VStack gap={5} maxWidth={1200}>
          <Skeleton width={240} height={32} radius={2} index={0} />
          <Grid columns={{ minWidth: 210, max: 4 }} gap={4}>
            <Skeleton height={124} radius={3} index={1} />
            <Skeleton height={124} radius={3} index={2} />
            <Skeleton height={124} radius={3} index={3} />
            <Skeleton height={124} radius={3} index={4} />
          </Grid>
          <Skeleton height={300} radius={3} index={5} />
        </VStack>
      </AppShell>
    );
  }

  if (sessionError && !admin) {
    return (
      <AppShell variant="section" height="fill">
        <Center minHeight="100dvh" padding={6}>
          <Card width="100%" maxWidth={440} padding={6}>
            <EmptyState
              headingLevel={1}
              icon={<AlertCircle size={28} />}
              title="NOC Connection Error"
              description={sessionError}
              actions={
                <HStack gap={2} justify="center" wrap="wrap">
                  <Button
                    label="Retry"
                    variant="primary"
                    icon={<RefreshCw size={14} />}
                    onClick={() => void verifyAdminSession()}
                  />
                  <Button
                    label="Reset Session"
                    variant="secondary"
                    onClick={handleLogout}
                  />
                </HStack>
              }
            />
          </Card>
        </Center>
      </AppShell>
    );
  }

  if (!admin) {
    return (
      <AdminLoginCard
        onAuthenticated={(me) => void handleAuthenticated(me)}
      />
    );
  }

  const tabMeta: Record<AdminTab, { title: string; subtitle: string }> = {
    overview: {
      title: "NOC Operations Overview",
      subtitle:
        "Real-time subscriber counts, installation queue, and Abuja estate status.",
    },
    subscribers: {
      title: "Subscribers & Install Queue",
      subtitle:
        "Provision ONTs, manage billing states, and dispatch RADIUS CoA session kicks.",
    },
    locations: {
      title: "Locations & Estates",
      subtitle:
        "Manage fiber coverage estates across Abuja and bind MikroTik edge routers.",
    },
    routers: {
      title: "MikroTik Routers",
      subtitle:
        "Configure RouterOS v7 NAS appliances, RADIUS secrets, and API endpoints.",
    },
  };

  return (
    <AppShell
      variant="section"
      height="fill"
      sideNav={
        <AdminSidebar
          admin={admin}
          activeTab={activeTab}
          pendingInstallCount={pendingInstallCount}
          onSelectTab={(tab) => setActiveTab(tab)}
          onLogout={handleLogout}
        />
      }
    >
      <Layout
        height="fill"
        contentWidth={1280}
        header={
          <LayoutHeader hasDivider padding={5}>
            <HStack justify="between" vAlign="center" wrap="wrap" gap={3}>
              <VStack gap={0.5}>
                <Heading level={1}>{tabMeta[activeTab].title}</Heading>
                <Text type="supporting" color="secondary">
                  {tabMeta[activeTab].subtitle}
                </Text>
              </VStack>

              <Button
                label="Refresh Data"
                variant="secondary"
                size="sm"
                isLoading={refreshing}
                isDisabled={dataLoading}
                icon={<RefreshCw size={14} />}
                onClick={() => void loadOperationalData(true)}
              />
            </HStack>
          </LayoutHeader>
        }
        content={
          <LayoutContent padding={6}>
            <VStack gap={5}>
              {dataError ? (
                <Banner
                  status="error"
                  title="NOC telemetry fetch error"
                  description={dataError}
                  collapsible={false}
                  endContent={
                    <Button
                      label="Retry Fetch"
                      size="sm"
                      variant="secondary"
                      onClick={() => void loadOperationalData(false)}
                    />
                  }
                />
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
            </VStack>
          </LayoutContent>
        }
      />
    </AppShell>
  );
}
