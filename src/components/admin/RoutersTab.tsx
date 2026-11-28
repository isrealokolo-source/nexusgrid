"use client";

import React, { useCallback, useMemo, useState } from "react";
import { Download, FileCode2, Plus, Router, Trash2 } from "lucide-react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Code } from "@astryxdesign/core/Code";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { ScrollableArea } from "@astryxdesign/core/ScrollableArea";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Table, type TableColumn } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Toolbar } from "@astryxdesign/core/Toolbar";
import { VStack } from "@astryxdesign/core/VStack";
import { adminApi } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { AdminRouter } from "@/types/api";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastProvider";

interface RoutersTabProps {
  routers: AdminRouter[];
  loading: boolean;
  onRefresh: () => Promise<void> | void;
}

type RouterRow = AdminRouter & Record<string, unknown>;

export function RoutersTab({ routers, loading, onRefresh }: RoutersTabProps) {
  const toast = useToast();

  // Add Router Modal state
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [ipAddress, setIpAddress] = useState("");
  const [apiPort, setApiPort] = useState<number>(443);
  const [apiUsername, setApiUsername] = useState("nexusgrid_api");
  const [radiusSecret, setRadiusSecret] = useState("");
  const [apiPassword, setApiPassword] = useState("");
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Script Modal state
  const [scriptRouter, setScriptRouter] = useState<AdminRouter | null>(null);
  const [scriptContent, setScriptContent] = useState<string>("");
  const [scriptLoading, setScriptLoading] = useState<boolean>(false);
  const [scriptError, setScriptError] = useState<string | null>(null);

  // Delete Router Modal state
  const [deleteTarget, setDeleteTarget] = useState<AdminRouter | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);

  const resetAddForm = () => {
    setName("");
    setIpAddress("");
    setApiPort(443);
    setApiUsername("nexusgrid_api");
    setRadiusSecret("");
    setApiPassword("");
    setFormError(null);
  };

  const handleCreateRouter = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (creating) return;

    if (!name.trim()) {
      setFormError(
        "Enter a router hostname/identifier (e.g. Lummi-CCR2004-01)."
      );
      return;
    }
    if (!ipAddress.trim()) {
      setFormError("Enter the router WireGuard or management IP address.");
      return;
    }

    const parsedPort = Number.isInteger(apiPort) ? apiPort : 443;
    if (parsedPort < 1 || parsedPort > 65535) {
      setFormError("API port must be a valid TCP port between 1 and 65535.");
      return;
    }

    setCreating(true);
    setFormError(null);
    try {
      await adminApi.createRouter({
        name: name.trim(),
        ip_address: ipAddress.trim(),
        api_port: parsedPort,
        api_username: apiUsername.trim() || "nexusgrid_api",
        radius_secret: radiusSecret.trim() || undefined,
        api_password: apiPassword.trim() || undefined,
      });
      const createdName = name.trim();
      setAddOpen(false);
      resetAddForm();
      toast.success(
        "Router provisioned",
        `${createdName} added. Open RouterOS Script to apply v7 configuration.`
      );
      await onRefresh();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to register router.";
      setFormError(msg);
    } finally {
      setCreating(false);
    }
  };

  const handleOpenScript = useCallback(async (router: AdminRouter) => {
    setScriptRouter(router);
    setScriptContent("");
    setScriptError(null);
    setScriptLoading(true);

    try {
      const script = await adminApi.getRouterScript(router.id);
      setScriptContent(script);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to retrieve RouterOS v7 provisioning script.";
      setScriptError(msg);
    } finally {
      setScriptLoading(false);
    }
  }, []);

  const handleDownloadRsc = () => {
    if (!scriptRouter || !scriptContent) return;
    const slug = scriptRouter.name
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const filename = `${slug || `router-${scriptRouter.id}`}-routeros-v7.rsc`;

    const blob = new Blob([scriptContent], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.info("Script downloaded", `Saved ${filename}.`);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    const target = deleteTarget;
    setDeleting(true);
    try {
      await adminApi.deleteRouter(target.id);
      setDeleteTarget(null);
      toast.success(
        "Router deleted",
        `${target.name} removed from NOC inventory.`
      );
      await onRefresh();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not delete router.";
      setDeleteTarget(null);
      toast.error("Delete failed", msg);
    } finally {
      setDeleting(false);
    }
  };

  const columns: TableColumn<RouterRow>[] = useMemo(
    () => [
      {
        key: "name",
        header: "Router Name",
        renderCell: (router) => (
          <VStack gap={0.5}>
            <Text weight="semibold">{router.name}</Text>
            <Text type="code" color="secondary">
              user: {router.api_username}
            </Text>
          </VStack>
        ),
      },
      {
        key: "ip_address",
        header: "IP Address",
        renderCell: (router) => <Code>{router.ip_address}</Code>,
      },
      {
        key: "api_port",
        header: "API Port",
        renderCell: (router) => <Code>{String(router.api_port)}</Code>,
      },
      {
        key: "status",
        header: "Status",
        renderCell: (router) => <StatusBadge status={router.status} />,
      },
      {
        key: "last_seen",
        header: "Last Seen",
        renderCell: (router) => (
          <Text hasTabularNumbers color="secondary">
            {formatDateTime(router.last_seen)}
          </Text>
        ),
      },
      {
        key: "actions",
        header: "Actions",
        align: "end",
        renderCell: (router) => (
          <HStack gap={2} justify="end" vAlign="center" wrap="wrap">
            <Button
              label="RouterOS Script"
              size="sm"
              variant="secondary"
              icon={<FileCode2 size={14} />}
              onClick={() => void handleOpenScript(router)}
            />
            <Button
              label="Delete"
              size="sm"
              variant="destructive"
              icon={<Trash2 size={14} />}
              onClick={() => setDeleteTarget(router)}
            />
          </HStack>
        ),
      },
    ],
    [handleOpenScript]
  );

  return (
    <VStack gap={4}>
      <Toolbar
        label="MikroTik router actions"
        startContent={
          <VStack gap={0.5}>
            <Heading level={2}>MikroTik NAS Routers</Heading>
            <Text type="supporting" color="secondary">
              Manage core/edge MikroTik routers, RADIUS peering, and RouterOS v7
              bootstrap scripts.
            </Text>
          </VStack>
        }
        endContent={
          <Button
            label="Add Router"
            variant="primary"
            size="sm"
            icon={<Plus size={15} />}
            onClick={() => {
              resetAddForm();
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
            label="Managed MikroTik Routers"
            axis="inline"
            width="100%"
          >
            <Table
              data={routers as RouterRow[]}
              columns={columns}
              idKey="id"
              hasHover
              density="balanced"
              verticalAlign="middle"
              emptyState={
                <EmptyState
                  isCompact
                  icon={<Router size={24} />}
                  title="No MikroTik routers registered"
                  description="Add an edge router to generate its RouterOS v7 RADIUS & REST API configuration script."
                />
              }
            />
          </ScrollableArea>
        )}
      </Card>

      {/* Add Router Dialog */}
      <Dialog
        isOpen={addOpen}
        onOpenChange={(open) => {
          if (!creating) setAddOpen(open);
        }}
        width={520}
        purpose={creating ? "required" : "form"}
        padding={5}
      >
        <DialogHeader
          title="Add MikroTik Router"
          subtitle="Register a RouterOS v7 NAS device. Secrets left blank are auto-generated securely by the backend."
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

          <form method="post" onSubmit={(e) => void handleCreateRouter(e)}>
            <FormLayout>
              <Grid columns={{ minWidth: 200, max: 2 }} gap={3}>
                <TextInput
                  label="Router Name"
                  htmlName="name"
                  isRequired
                  hasAutoFocus
                  hasSpellCheck={false}
                  hasAutoCorrect={false}
                  value={name}
                  onChange={setName}
                  placeholder="Lummi-CCR2004-01"
                  width="100%"
                />

                <TextInput
                  label="IP Address"
                  htmlName="ip_address"
                  isRequired
                  hasSpellCheck={false}
                  hasAutoCorrect={false}
                  autoCapitalize="none"
                  value={ipAddress}
                  onChange={setIpAddress}
                  placeholder="10.10.10.2"
                  width="100%"
                />
              </Grid>

              <Grid columns={{ minWidth: 200, max: 2 }} gap={3}>
                <NumberInput
                  label="API Port"
                  htmlName="api_port"
                  value={apiPort}
                  onChange={setApiPort}
                  min={1}
                  max={65535}
                  isIntegerOnly
                  isWheelEnabled={false}
                  width="100%"
                />

                <TextInput
                  label="API Username"
                  htmlName="api_username"
                  hasSpellCheck={false}
                  hasAutoCorrect={false}
                  autoCapitalize="none"
                  value={apiUsername}
                  onChange={setApiUsername}
                  placeholder="nexusgrid_api"
                  width="100%"
                />
              </Grid>

              <PasswordInput
                label="RADIUS Secret"
                isOptional
                htmlName="radius_secret"
                autoComplete="new-password"
                value={radiusSecret}
                onChange={setRadiusSecret}
                placeholder="Leave blank to auto-generate"
              />

              <PasswordInput
                label="API Password"
                isOptional
                htmlName="api_password"
                autoComplete="new-password"
                value={apiPassword}
                onChange={setApiPassword}
                placeholder="Leave blank to auto-generate"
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
                  label="Add Router"
                  variant="primary"
                  isLoading={creating}
                />
              </HStack>
            </FormLayout>
          </form>
        </VStack>
      </Dialog>

      {/* RouterOS v7 Provisioning Script Dialog */}
      <Dialog
        isOpen={Boolean(scriptRouter)}
        onOpenChange={(open) => {
          if (!open) setScriptRouter(null);
        }}
        width={760}
        purpose="info"
        padding={5}
      >
        <DialogHeader
          title={
            scriptRouter
              ? `RouterOS v7 Script — ${scriptRouter.name}`
              : "RouterOS v7 Provisioning Script"
          }
          subtitle={
            scriptRouter
              ? `Paste into MikroTik Terminal or import as .rsc on ${scriptRouter.ip_address}.`
              : undefined
          }
          onOpenChange={(open) => {
            if (!open) setScriptRouter(null);
          }}
        />

        <VStack gap={3} paddingBlockStart={4}>
          {scriptLoading ? (
            <VStack gap={2}>
              <Skeleton width={220} height={24} radius={2} index={0} />
              <Skeleton height={300} radius={2} index={1} />
            </VStack>
          ) : scriptError ? (
            <Banner
              status="error"
              title="Could not load RouterOS script"
              description={scriptError}
              collapsible={false}
            />
          ) : (
            <CodeBlock
              code={scriptContent}
              title={
                scriptRouter
                  ? `${scriptRouter.name}-routeros-v7.rsc`
                  : "routeros-v7.rsc"
              }
              hasLanguageLabel={false}
              hasLineNumbers
              hasCopyButton
              maxHeight="55dvh"
              size="sm"
              width="100%"
              onCopy={() =>
                toast.success(
                  "Script copied",
                  "RouterOS v7 provisioning script copied to clipboard."
                )
              }
              endContent={
                <Button
                  label="Download .rsc"
                  size="sm"
                  variant="secondary"
                  icon={<Download size={14} />}
                  onClick={handleDownloadRsc}
                />
              }
            />
          )}
        </VStack>
      </Dialog>

      {/* Delete Router AlertDialog */}
      <AlertDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
        title="Delete MikroTik Router?"
        description={
          deleteTarget
            ? `Permanently delete ${deleteTarget.name} (${deleteTarget.ip_address}) from Nexusgrid NOC? Estates linked to this router will need to be reassigned.`
            : ""
        }
        actionLabel="Delete Router"
        actionVariant="destructive"
        isActionLoading={deleting}
        onAction={() => void handleConfirmDelete()}
      />
    </VStack>
  );
}
