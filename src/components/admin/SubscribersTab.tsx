"use client";

import React, { useCallback, useMemo, useState } from "react";
import {
  PauseCircle,
  PlayCircle,
  Search,
  Unplug,
  Users,
  Wrench,
} from "lucide-react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Code } from "@astryxdesign/core/Code";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { ScrollableArea } from "@astryxdesign/core/ScrollableArea";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Table, type TableColumn } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { adminApi } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { AdminRole, AdminSubscriber } from "@/types/api";
import { CopyButton } from "@/components/ui/CopyButton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastProvider";
import { MarkInstalledModal } from "./MarkInstalledModal";

export type SubscriberFilter =
  | "all"
  | "pending_install"
  | "active"
  | "suspended";

interface SubscribersTabProps {
  subscribers: AdminSubscriber[];
  loading: boolean;
  adminRole: AdminRole;
  filter: SubscriberFilter;
  onFilterChange: (filter: SubscriberFilter) => void;
  onRefresh: () => Promise<void> | void;
}

type SubscriberRow = AdminSubscriber & Record<string, unknown>;

export function SubscribersTab({
  subscribers,
  loading,
  adminRole,
  filter,
  onFilterChange,
  onRefresh,
}: SubscribersTabProps) {
  const toast = useToast();

  const [query, setQuery] = useState("");
  const [installTarget, setInstallTarget] = useState<AdminSubscriber | null>(
    null
  );
  const [suspendTarget, setSuspendTarget] = useState<AdminSubscriber | null>(
    null
  );
  const [kickTarget, setKickTarget] = useState<AdminSubscriber | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [modalLoading, setModalLoading] = useState(false);

  const canManageBillingStatus = adminRole !== "field_tech";

  const counts = useMemo(
    () => ({
      all: subscribers.length,
      pending_install: subscribers.filter(
        (s) => s.install_status === "pending_install"
      ).length,
      active: subscribers.filter((s) => s.status === "active").length,
      suspended: subscribers.filter((s) => s.status === "suspended").length,
    }),
    [subscribers]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return subscribers.filter((sub) => {
      if (
        filter === "pending_install" &&
        sub.install_status !== "pending_install"
      ) {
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
      const msg =
        err instanceof Error ? err.message : "Could not suspend subscriber.";
      setSuspendTarget(null);
      toast.error("Suspend failed", msg);
    } finally {
      setModalLoading(false);
    }
  };

  const handleReactivate = useCallback(
    async (sub: AdminSubscriber) => {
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
        const msg =
          err instanceof Error
            ? err.message
            : "Could not reactivate subscriber.";
        toast.error("Reactivation failed", msg);
      } finally {
        setActionLoadingId(null);
      }
    },
    [actionLoadingId, onRefresh, toast]
  );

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
      const msg =
        err instanceof Error ? err.message : "Could not kick PPPoE session.";
      setKickTarget(null);
      toast.error("Kick session failed", msg);
    } finally {
      setModalLoading(false);
    }
  };

  const columns: TableColumn<SubscriberRow>[] = useMemo(
    () => [
      {
        key: "subscriber",
        header: "Subscriber",
        renderCell: (sub) => (
          <VStack gap={0.5}>
            <Text weight="semibold">{sub.full_name}</Text>
            <Text type="supporting" color="secondary">
              {sub.email}
            </Text>
            <Text type="code" color="secondary" hasTabularNumbers>
              {sub.phone}
            </Text>
          </VStack>
        ),
      },
      {
        key: "pppoe_username",
        header: "PPPoE Username",
        renderCell: (sub) => (
          <HStack gap={1} vAlign="center">
            <Code>{sub.pppoe_username}</Code>
            <CopyButton
              value={sub.pppoe_username}
              label={`Copy ${sub.pppoe_username}`}
              iconOnly
              onCopied={() =>
                toast.info("Copied", `${sub.pppoe_username} copied.`)
              }
            />
          </HStack>
        ),
      },
      {
        key: "plan_name",
        header: "Plan",
        renderCell: (sub) => (
          <Text weight="medium">{sub.plan_name ?? "—"}</Text>
        ),
      },
      {
        key: "premises",
        header: "Estate & Address",
        renderCell: (sub) => (
          <VStack gap={0.5} maxWidth={220}>
            <Text weight="medium" maxLines={1}>
              {sub.location_name ?? "—"}
            </Text>
            <Text type="supporting" color="secondary" maxLines={1}>
              {sub.street_address ?? "—"}
            </Text>
          </VStack>
        ),
      },
      {
        key: "status",
        header: "Account",
        renderCell: (sub) => <StatusBadge status={sub.status} />,
      },
      {
        key: "install_status",
        header: "Install & ONT",
        renderCell: (sub) => (
          <VStack gap={1} hAlign="start">
            <StatusBadge status={sub.install_status} />
            {sub.ont_serial ? <Code>{sub.ont_serial}</Code> : null}
          </VStack>
        ),
      },
      {
        key: "next_billing_date",
        header: "Next Billing",
        renderCell: (sub) => (
          <Text hasTabularNumbers color="secondary">
            {formatDate(sub.next_billing_date)}
          </Text>
        ),
      },
      {
        key: "actions",
        header: "Actions",
        align: "end",
        renderCell: (sub) => {
          const isRowBusy = actionLoadingId === sub.id;
          return (
            <HStack gap={1.5} justify="end" vAlign="center" wrap="wrap">
              {sub.install_status === "pending_install" ? (
                <Button
                  label="Mark Installed"
                  size="sm"
                  variant="primary"
                  icon={<Wrench size={14} />}
                  onClick={() => setInstallTarget(sub)}
                />
              ) : null}

              {canManageBillingStatus && sub.status === "active" ? (
                <Button
                  label="Suspend"
                  size="sm"
                  variant="destructive"
                  icon={<PauseCircle size={14} />}
                  onClick={() => setSuspendTarget(sub)}
                />
              ) : null}

              {canManageBillingStatus && sub.status === "suspended" ? (
                <Button
                  label="Reactivate"
                  size="sm"
                  variant="secondary"
                  isLoading={isRowBusy}
                  isDisabled={isRowBusy}
                  icon={<PlayCircle size={14} />}
                  onClick={() => void handleReactivate(sub)}
                />
              ) : null}

              <IconButton
                label={`Kick PPPoE session for ${sub.full_name}`}
                tooltip="Kick PPPoE Session (RADIUS CoA)"
                size="sm"
                variant="ghost"
                icon={<Unplug size={15} />}
                onClick={() => setKickTarget(sub)}
              />
            </HStack>
          );
        },
      },
    ],
    [actionLoadingId, canManageBillingStatus, handleReactivate, toast]
  );

  return (
    <VStack gap={4}>
      {/* Search & Status Segment Filter Bar */}
      <Card padding={4}>
        <VStack as="search" className="ng-toolbar-container">
          <VStack className="ng-toolbar-grid">
            <VStack width="100%" maxWidth={420}>
              <TextInput
                type="search"
                label="Search subscribers"
                isLabelHidden
                value={query}
                onChange={setQuery}
                hasClear
                startIcon={<Search size={16} />}
                hasSpellCheck={false}
                hasAutoCorrect={false}
                placeholder="Search name, email, phone, PPPoE, address, or ONT serial..."
                width="100%"
              />
            </VStack>

            <ScrollableArea
              label="Subscriber status filter segments"
              axis="inline"
            >
              <SegmentedControl
                label="Filter subscribers by status"
                size="sm"
                value={filter}
                onChange={(val) => onFilterChange(val as SubscriberFilter)}
              >
                <SegmentedControlItem
                  value="all"
                  label={`All (${counts.all})`}
                />
                <SegmentedControlItem
                  value="pending_install"
                  label={`Pending Install (${counts.pending_install})`}
                />
                <SegmentedControlItem
                  value="active"
                  label={`Active (${counts.active})`}
                />
                <SegmentedControlItem
                  value="suspended"
                  label={`Suspended (${counts.suspended})`}
                />
              </SegmentedControl>
            </ScrollableArea>
          </VStack>
        </VStack>
      </Card>

      {/* Subscribers Data Table */}
      <Card padding={0}>
        {loading ? (
          <VStack gap={2} padding={4}>
            <Skeleton height={44} radius={2} index={0} />
            <Skeleton height={54} radius={2} index={1} />
            <Skeleton height={54} radius={2} index={2} />
            <Skeleton height={54} radius={2} index={3} />
          </VStack>
        ) : (
          <ScrollableArea
            label="NFiber Subscribers and Installation Queue"
            axis="inline"
            width="100%"
          >
            <Table
              data={filtered as SubscriberRow[]}
              columns={columns}
              idKey="id"
              hasHover
              density="balanced"
              verticalAlign="middle"
              emptyState={
                <EmptyState
                  isCompact
                  icon={<Users size={24} />}
                  title={
                    subscribers.length === 0
                      ? "No subscribers registered yet"
                      : "No subscribers match your current filter"
                  }
                  description={
                    subscribers.length === 0
                      ? "New customer signups from the public checkout will populate here."
                      : "Try clearing your search query or switching status segments."
                  }
                />
              }
            />
          </ScrollableArea>
        )}
      </Card>

      {/* Modals & AlertDialogs */}
      <MarkInstalledModal
        subscriber={installTarget}
        onClose={() => setInstallTarget(null)}
        onSuccess={onRefresh}
      />

      <AlertDialog
        isOpen={Boolean(suspendTarget)}
        onOpenChange={(open) => {
          if (!open && !modalLoading) setSuspendTarget(null);
        }}
        title="Suspend Subscriber Service?"
        description={
          suspendTarget
            ? `This will immediately suspend ${suspendTarget.full_name} (${suspendTarget.pppoe_username}) and dispatch a RADIUS CoA disconnect to terminate their active PPPoE session.`
            : ""
        }
        actionLabel="Suspend Subscriber"
        actionVariant="destructive"
        isActionLoading={modalLoading}
        onAction={() => void handleConfirmSuspend()}
      />

      <AlertDialog
        isOpen={Boolean(kickTarget)}
        onOpenChange={(open) => {
          if (!open && !modalLoading) setKickTarget(null);
        }}
        title="Kick Active PPPoE Session?"
        description={
          kickTarget
            ? `Send a RADIUS CoA disconnect packet for ${kickTarget.pppoe_username} (${kickTarget.full_name})? Their CPE/ONT will immediately reconnect and re-authenticate with updated attributes.`
            : ""
        }
        actionLabel="Kick Session"
        actionVariant="primary"
        isActionLoading={modalLoading}
        onAction={() => void handleConfirmKick()}
      />
    </VStack>
  );
}
