"use client";

import React, { useCallback, useMemo, useState } from "react";
import { MapPin, Plus } from "lucide-react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Code } from "@astryxdesign/core/Code";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { ScrollableArea } from "@astryxdesign/core/ScrollableArea";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Table, type TableColumn } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Toolbar } from "@astryxdesign/core/Toolbar";
import { VStack } from "@astryxdesign/core/VStack";
import { adminApi } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { AdminLocation, AdminRouter, LocationStatus } from "@/types/api";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastProvider";

interface LocationsTabProps {
  locations: AdminLocation[];
  routers: AdminRouter[];
  loading: boolean;
  onRefresh: () => Promise<void> | void;
}

const UNASSIGNED_ROUTER_VALUE = "__unassigned__";
type LocationRow = AdminLocation & Record<string, unknown>;

export function LocationsTab({
  locations,
  routers,
  loading,
  onRefresh,
}: LocationsTabProps) {
  const toast = useToast();

  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [city, setCity] = useState("Abuja");
  const [routerIdStr, setRouterIdStr] = useState<string>(
    UNASSIGNED_ROUTER_VALUE
  );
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
    setRouterIdStr(UNASSIGNED_ROUTER_VALUE);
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
        router_id:
          routerIdStr && routerIdStr !== UNASSIGNED_ROUTER_VALUE
            ? Number(routerIdStr)
            : null,
        status,
      });
      const createdName = name.trim();
      setAddOpen(false);
      resetForm();
      toast.success(
        "Location added",
        `${createdName} has been added to NFiber coverage.`
      );
      await onRefresh();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to create location.";
      setFormError(msg);
    } finally {
      setCreating(false);
    }
  };

  const handleStatusChange = useCallback(
    async (loc: AdminLocation, nextStatus: LocationStatus) => {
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
        const msg =
          err instanceof Error
            ? err.message
            : "Could not update location status.";
        toast.error("Status update failed", msg);
      } finally {
        setUpdatingId(null);
      }
    },
    [onRefresh, toast, updatingId]
  );

  const columns: TableColumn<LocationRow>[] = useMemo(
    () => [
      {
        key: "name",
        header: "Estate Name",
        renderCell: (loc) => <Text weight="semibold">{loc.name}</Text>,
      },
      {
        key: "city",
        header: "City",
        renderCell: (loc) => <Text color="secondary">{loc.city}</Text>,
      },
      {
        key: "router",
        header: "Assigned Router",
        renderCell: (loc) => {
          const assignedRouter =
            loc.router_id !== null ? routerMap.get(loc.router_id) : undefined;
          if (loc.router_name || assignedRouter) {
            return (
              <VStack gap={0.5} hAlign="start">
                <Text weight="medium">
                  {loc.router_name ?? assignedRouter?.name}
                </Text>
                {assignedRouter ? (
                  <Code>{assignedRouter.ip_address}</Code>
                ) : null}
              </VStack>
            );
          }
          return <Text color="secondary">Unassigned</Text>;
        },
      },
      {
        key: "status",
        header: "Current Status",
        renderCell: (loc) => <StatusBadge status={loc.status} />,
      },
      {
        key: "created_at",
        header: "Created",
        renderCell: (loc) => (
          <Text hasTabularNumbers color="secondary">
            {formatDate(loc.created_at)}
          </Text>
        ),
      },
      {
        key: "status_control",
        header: "Status Control",
        align: "end",
        renderCell: (loc) => {
          const isUpdating = updatingId === loc.id;
          return (
            <HStack justify="end" vAlign="center">
              <Selector
                label={`Coverage status for ${loc.name}`}
                isLabelHidden
                size="sm"
                variant="secondary"
                width={176}
                value={loc.status}
                isLoading={isUpdating}
                isDisabled={isUpdating}
                options={[
                  { value: "active", label: "Active" },
                  { value: "coming_soon", label: "Coming Soon" },
                  { value: "full", label: "Full (At Capacity)" },
                ]}
                onChange={(val) => {
                  if (val) {
                    void handleStatusChange(loc, val as LocationStatus);
                  }
                }}
              />
            </HStack>
          );
        },
      },
    ],
    [handleStatusChange, routerMap, updatingId]
  );

  const routerOptions = useMemo(
    () => [
      { value: UNASSIGNED_ROUTER_VALUE, label: "Unassigned (Select later)" },
      ...routers.map((r) => ({
        value: String(r.id),
        label: `${r.name} (${r.ip_address})`,
      })),
    ],
    [routers]
  );

  return (
    <VStack gap={4}>
      <Toolbar
        label="Location management actions"
        startContent={
          <VStack gap={0.5}>
            <Heading level={2}>Estates &amp; Coverage Locations</Heading>
            <Text type="supporting" color="secondary">
              Control public checkout availability and MikroTik NAS assignment
              per estate.
            </Text>
          </VStack>
        }
        endContent={
          <Button
            label="Add Location"
            variant="primary"
            size="sm"
            icon={<Plus size={15} />}
            onClick={() => {
              resetForm();
              setAddOpen(true);
            }}
          />
        }
      />

      <Card padding={0}>
        {loading ? (
          <VStack gap={2} padding={4}>
            <Skeleton height={44} radius={2} index={0} />
            <Skeleton height={50} radius={2} index={1} />
            <Skeleton height={50} radius={2} index={2} />
          </VStack>
        ) : (
          <ScrollableArea
            label="Estates and coverage locations"
            axis="inline"
            width="100%"
          >
            <Table
              data={locations as LocationRow[]}
              columns={columns}
              idKey="id"
              hasHover
              density="balanced"
              verticalAlign="middle"
              emptyState={
                <EmptyState
                  isCompact
                  icon={<MapPin size={24} />}
                  title="No coverage locations configured"
                  description="Add your first Abuja estate to make it selectable on the public NFiber checkout."
                />
              }
            />
          </ScrollableArea>
        )}
      </Card>

      {/* Add Location Dialog */}
      <Dialog
        isOpen={addOpen}
        onOpenChange={(open) => {
          if (!creating) setAddOpen(open);
        }}
        width={460}
        purpose={creating ? "required" : "form"}
        padding={5}
      >
        <DialogHeader
          title="Add Estate / Coverage Location"
          subtitle="Register a new residential estate or commercial district in Abuja."
          onOpenChange={creating ? undefined : setAddOpen}
        />

        <VStack gap={4} paddingBlockStart={4}>
          {formError ? (
            <Banner
              status="error"
              title="Validation error"
              description={formError}
              collapsible={false}
            />
          ) : null}

          <form
            method="post"
            onSubmit={(e) => void handleCreateLocation(e)}
          >
            <FormLayout>
              <TextInput
                label="Estate Name"
                htmlName="name"
                isRequired
                hasAutoFocus
                value={name}
                onChange={setName}
                placeholder="e.g. Brains & Hammers City, Life Camp"
                width="100%"
              />

              <TextInput
                label="City"
                htmlName="city"
                isRequired
                value={city}
                onChange={setCity}
                placeholder="Abuja"
                width="100%"
              />

              <Selector
                label="Assigned MikroTik Router"
                hasSearch={routers.length > 4}
                value={routerIdStr}
                onChange={(val) =>
                  setRouterIdStr(val ?? UNASSIGNED_ROUTER_VALUE)
                }
                options={routerOptions}
                width="100%"
              />

              <Selector
                label="Initial Availability Status"
                value={status}
                onChange={(val) => {
                  if (val) setStatus(val as LocationStatus);
                }}
                options={[
                  { value: "active", label: "Active (Open for signups)" },
                  { value: "coming_soon", label: "Coming Soon" },
                  { value: "full", label: "Full (At Capacity)" },
                ]}
                width="100%"
              />

              <HStack justify="end" gap={2} paddingBlockStart={2}>
                <Button
                  label="Cancel"
                  variant="secondary"
                  isDisabled={creating}
                  onClick={() => setAddOpen(false)}
                />
                <Button
                  type="submit"
                  label="Create Location"
                  variant="primary"
                  isLoading={creating}
                />
              </HStack>
            </FormLayout>
          </form>
        </VStack>
      </Dialog>
    </VStack>
  );
}
