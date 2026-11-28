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
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { Code } from "@astryxdesign/core/Code";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { List, ListItem } from "@astryxdesign/core/List";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { Toolbar } from "@astryxdesign/core/Toolbar";
import { VStack } from "@astryxdesign/core/VStack";
import { formatDate } from "@/lib/format";
import type { AdminLocation, AdminRouter, AdminSubscriber } from "@/types/api";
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
  const [installTarget, setInstallTarget] = useState<AdminSubscriber | null>(
    null
  );

  const stats = useMemo(() => {
    const activeSubs = subscribers.filter((s) => s.status === "active").length;
    const suspendedSubs = subscribers.filter(
      (s) => s.status === "suspended"
    ).length;
    const pendingInstalls = subscribers.filter(
      (s) => s.install_status === "pending_install"
    );
    const activeLocations = locations.filter(
      (l) => l.status === "active"
    ).length;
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
      <VStack gap={5}>
        <Grid columns={{ minWidth: 210, max: 4 }} gap={4}>
          <Skeleton height={124} radius={3} index={0} />
          <Skeleton height={124} radius={3} index={1} />
          <Skeleton height={124} radius={3} index={2} />
          <Skeleton height={124} radius={3} index={3} />
        </Grid>
        <Skeleton height={280} radius={3} index={4} />
      </VStack>
    );
  }

  return (
    <VStack gap={6}>
      {/* 4 KPI Stat Cards */}
      <Grid columns={{ minWidth: 210, max: 4 }} gap={4}>
        {/* Card 1: Total Subscribers */}
        <Card padding={4} height="100%">
          <VStack gap={3} justify="between" height="100%">
            <HStack justify="between" vAlign="center" gap={2}>
              <Text type="supporting" color="secondary" weight="medium">
                Total Subscribers
              </Text>
              <Icon icon={Users} size="sm" color="secondary" />
            </HStack>

            <Text type="display-3" weight="semibold" hasTabularNumbers>
              {stats.totalSubs}
            </Text>

            <HStack gap={1.5} vAlign="center" wrap="wrap">
              <Token
                size="sm"
                color="green"
                label={`${stats.activeSubs} active`}
              />
              <Token
                size="sm"
                color="red"
                label={`${stats.suspendedSubs} suspended`}
              />
            </HStack>
          </VStack>
        </Card>

        {/* Card 2: Pending Installations (Clickable Shortcut) */}
        <ClickableCard
          label={`Open pending installation queue (${stats.pendingInstallCount} pending)`}
          padding={4}
          height="100%"
          onClick={onJumpToPendingInstalls}
        >
          <VStack gap={3} justify="between" height="100%">
            <HStack justify="between" vAlign="center" gap={2}>
              <Text type="supporting" color="secondary" weight="medium">
                Pending Installations
              </Text>
              <Icon icon={Clock} size="sm" color="warning" />
            </HStack>

            <Text type="display-3" weight="semibold" hasTabularNumbers>
              {stats.pendingInstallCount}
            </Text>

            <HStack justify="between" vAlign="center" gap={2}>
              <Text type="supporting" color="accent" weight="semibold">
                Open install queue
              </Text>
              <Icon icon={ArrowRight} size="xsm" color="accent" />
            </HStack>
          </VStack>
        </ClickableCard>

        {/* Card 3: Active Estates / Locations */}
        <Card padding={4} height="100%">
          <VStack gap={3} justify="between" height="100%">
            <HStack justify="between" vAlign="center" gap={2}>
              <Text type="supporting" color="secondary" weight="medium">
                Active Estates
              </Text>
              <Icon icon={MapPin} size="sm" color="success" />
            </HStack>

            <Text type="display-3" weight="semibold" hasTabularNumbers>
              {stats.activeLocations}
            </Text>

            <Text type="supporting" color="secondary" hasTabularNumbers>
              of {stats.totalLocations} registered locations
            </Text>
          </VStack>
        </Card>

        {/* Card 4: Managed Routers */}
        <Card padding={4} height="100%">
          <VStack gap={3} justify="between" height="100%">
            <HStack justify="between" vAlign="center" gap={2}>
              <Text type="supporting" color="secondary" weight="medium">
                Managed Routers
              </Text>
              <Icon icon={Router} size="sm" color="secondary" />
            </HStack>

            <HStack gap={1.5} vAlign="end">
              <Text type="display-3" weight="semibold" hasTabularNumbers>
                {stats.onlineRouters}
              </Text>
              <Text color="secondary" hasTabularNumbers>
                / {stats.totalRouters}
              </Text>
            </HStack>

            <Text type="supporting" color="secondary" hasTabularNumbers>
              {stats.onlineRouters} online ·{" "}
              {stats.totalRouters - stats.onlineRouters} other
            </Text>
          </VStack>
        </Card>
      </Grid>

      {/* Recent Pending Installations Queue (Dense Rows via List/ListItem) */}
      <Card padding={5}>
        <VStack gap={3}>
          <Toolbar
            label="Pending installations queue actions"
            startContent={
              <VStack gap={0.5}>
                <Heading level={2}>Recent Pending Installations</Heading>
                <Text type="supporting" color="secondary">
                  Subscribers awaiting fiber drop and ONT serial provisioning.
                </Text>
              </VStack>
            }
            endContent={
              <Button
                label="View full queue"
                variant="ghost"
                size="sm"
                onClick={onJumpToPendingInstalls}
                endContent={<Icon icon={ArrowRight} size="xsm" />}
              />
            }
          />

          <Divider />

          {stats.recentPending.length === 0 ? (
            <EmptyState
              isCompact
              icon={<CheckCircle2 size={24} />}
              title="All fiber installations are up to date"
              description="New subscriber orders awaiting field installation will appear here automatically."
            />
          ) : (
            <List hasDividers density="balanced" edge="flush">
              {stats.recentPending.map((sub) => (
                <ListItem
                  key={sub.id}
                  align="center"
                  label={
                    <HStack gap={2} vAlign="center" wrap="wrap">
                      <Text weight="semibold">{sub.full_name}</Text>
                      <Code>{sub.pppoe_username}</Code>
                      <StatusBadge status={sub.status} />
                    </HStack>
                  }
                  description={
                    <Text type="supporting" color="secondary" hasTabularNumbers>
                      {`${sub.location_name ?? "Unassigned Estate"}${
                        sub.street_address ? ` · ${sub.street_address}` : ""
                      }${sub.plan_name ? ` · ${sub.plan_name}` : ""} · ${
                        sub.phone
                      } · Ordered ${formatDate(sub.created_at)}`}
                    </Text>
                  }
                  endContent={
                    <Button
                      label="Mark Installed"
                      variant="primary"
                      size="sm"
                      icon={<Wrench size={14} />}
                      onClick={() => setInstallTarget(sub)}
                    />
                  }
                />
              ))}
            </List>
          )}
        </VStack>
      </Card>

      <MarkInstalledModal
        subscriber={installTarget}
        onClose={() => setInstallTarget(null)}
        onSuccess={onRefresh}
      />
    </VStack>
  );
}
