"use client";

import React, { useId, useState } from "react";
import {
  Download,
  FileCode2,
  Loader2,
  Plus,
  Router,
  Trash2,
} from "lucide-react";
import { adminApi } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { AdminRouter } from "@/types/api";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { CopyButton } from "@/components/ui/CopyButton";
import { Modal } from "@/components/ui/Modal";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastProvider";

interface RoutersTabProps {
  routers: AdminRouter[];
  loading: boolean;
  onRefresh: () => Promise<void> | void;
}

export function RoutersTab({ routers, loading, onRefresh }: RoutersTabProps) {
  const toast = useToast();
  const captionId = useId();

  // Add Router Modal state
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [ipAddress, setIpAddress] = useState("");
  const [apiPort, setApiPort] = useState("443");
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
    setApiPort("443");
    setApiUsername("nexusgrid_api");
    setRadiusSecret("");
    setApiPassword("");
    setFormError(null);
  };

  const handleCreateRouter = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (creating) return;

    if (!name.trim()) {
      setFormError("Enter a router hostname/identifier (e.g. Lummi-CCR2004-01).");
      return;
    }
    if (!ipAddress.trim()) {
      setFormError("Enter the router WireGuard or management IP address.");
      return;
    }

    const parsedPort = apiPort.trim() ? Number(apiPort.trim()) : 443;
    if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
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
      const msg = err instanceof Error ? err.message : "Failed to register router.";
      setFormError(msg);
    } finally {
      setCreating(false);
    }
  };

  const handleOpenScript = async (router: AdminRouter) => {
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
  };

  const handleDownloadRsc = () => {
    if (!scriptRouter || !scriptContent) return;
    const slug = scriptRouter.name
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const filename = `${slug || `router-${scriptRouter.id}`}-routeros-v7.rsc`;

    const blob = new Blob([scriptContent], { type: "text/plain;charset=utf-8" });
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
      toast.success("Router deleted", `${target.name} removed from NOC inventory.`);
      await onRefresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not delete router.";
      setDeleteTarget(null);
      toast.error("Delete failed", msg);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-zinc-50">MikroTik NAS Routers</h2>
          <p className="text-xs text-zinc-400">
            Manage core/edge MikroTik routers, RADIUS peering, and RouterOS v7 bootstrap scripts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetAddForm();
            setAddOpen(true);
          }}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400 sm:text-sm"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Router</span>
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
        {loading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : routers.length === 0 ? (
          <div className="p-10 text-center">
            <Router className="mx-auto h-8 w-8 text-zinc-500" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-zinc-200">
              No MikroTik routers registered
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              Add an edge router to generate its RouterOS v7 RADIUS &amp; REST API configuration script.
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
                Managed MikroTik Routers
              </caption>
              <thead className="border-b border-zinc-800 bg-zinc-950 text-xs font-medium uppercase tracking-wider text-zinc-400">
                <tr>
                  <th scope="col" className="border-b border-zinc-800 px-4 py-3">
                    Router Name
                  </th>
                  <th scope="col" className="border-b border-zinc-800 px-4 py-3">
                    IP Address
                  </th>
                  <th scope="col" className="border-b border-zinc-800 px-4 py-3">
                    API Port
                  </th>
                  <th scope="col" className="border-b border-zinc-800 px-4 py-3">
                    Status
                  </th>
                  <th scope="col" className="border-b border-zinc-800 px-4 py-3">
                    Last Seen
                  </th>
                  <th scope="col" className="border-b border-zinc-800 px-4 py-3 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {routers.map((router) => (
                  <tr key={router.id} className="transition-colors hover:bg-zinc-800/40">
                    <th scope="row" className="px-4 py-3.5 text-left font-normal">
                      <p className="font-medium text-zinc-50">{router.name}</p>
                      <p className="mt-0.5 font-mono text-xs text-zinc-500">
                        user: {router.api_username}
                      </p>
                    </th>

                    <td data-col-label="IP Address" className="px-4 py-3.5">
                      <span className="rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5 font-mono text-xs text-zinc-200">
                        {router.ip_address}
                      </span>
                    </td>

                    <td
                      data-col-label="API Port"
                      className="px-4 py-3.5 font-mono text-xs text-zinc-300"
                    >
                      {router.api_port}
                    </td>

                    <td data-col-label="Status" className="px-4 py-3.5">
                      <StatusBadge status={router.status} />
                    </td>

                    <td
                      data-col-label="Last Seen"
                      className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-zinc-400"
                    >
                      {formatDateTime(router.last_seen)}
                    </td>

                    <td data-col-label="Actions" className="px-4 py-3.5 text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void handleOpenScript(router)}
                          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-800 hover:text-zinc-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500"
                        >
                          <FileCode2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                          <span>RouterOS Script</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeleteTarget(router)}
                          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-400 transition-colors hover:bg-rose-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Router Modal */}
      <Modal
        open={addOpen}
        onClose={() => {
          if (!creating) setAddOpen(false);
        }}
        title="Add MikroTik Router"
        description="Register a RouterOS v7 NAS device. Secrets left blank are auto-generated securely by the backend."
        maxWidthClass="max-w-lg"
        preventClose={creating}
      >
        <form method="post" onSubmit={(e) => void handleCreateRouter(e)} className="space-y-4">
          {formError ? (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300"
            >
              {formError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="router-name" className="text-sm font-medium text-zinc-200">
                Router Name <span aria-hidden="true" className="text-rose-400">*</span>
              </label>
              <input
                id="router-name"
                name="name"
                type="text"
                autoFocus
                required
                spellCheck={false}
                autoCorrect="off"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Lummi-CCR2004-01"
                className="ng-input min-h-[42px] w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-base text-zinc-50 placeholder:text-zinc-500 focus:border-zinc-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 sm:text-sm"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="router-ip" className="text-sm font-medium text-zinc-200">
                IP Address <span aria-hidden="true" className="text-rose-400">*</span>
              </label>
              <input
                id="router-ip"
                name="ip_address"
                type="text"
                required
                spellCheck={false}
                autoCorrect="off"
                autoCapitalize="none"
                value={ipAddress}
                onChange={(e) => setIpAddress(e.target.value)}
                placeholder="10.10.10.2"
                className="ng-input min-h-[42px] w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 font-mono text-base text-zinc-50 placeholder:text-zinc-500 focus:border-zinc-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 sm:text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="router-port" className="text-sm font-medium text-zinc-200">
                API Port
              </label>
              <input
                id="router-port"
                name="api_port"
                type="text"
                inputMode="numeric"
                value={apiPort}
                onChange={(e) => setApiPort(e.target.value)}
                placeholder="443"
                className="ng-input min-h-[42px] w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 font-mono text-base text-zinc-50 placeholder:text-zinc-500 focus:border-zinc-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 sm:text-sm"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="router-user" className="text-sm font-medium text-zinc-200">
                API Username
              </label>
              <input
                id="router-user"
                name="api_username"
                type="text"
                spellCheck={false}
                autoCorrect="off"
                autoCapitalize="none"
                value={apiUsername}
                onChange={(e) => setApiUsername(e.target.value)}
                placeholder="nexusgrid_api"
                className="ng-input min-h-[42px] w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 font-mono text-base text-zinc-50 placeholder:text-zinc-500 focus:border-zinc-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 sm:text-sm"
              />
            </div>
          </div>

          <PasswordInput
            id="router-radius-secret"
            name="radius_secret"
            label="RADIUS Secret (Optional)"
            autoComplete="new-password"
            value={radiusSecret}
            onChange={(e) => setRadiusSecret(e.target.value)}
            placeholder="Leave blank to auto-generate"
          />

          <PasswordInput
            id="router-api-password"
            name="api_password"
            label="API Password (Optional)"
            autoComplete="new-password"
            value={apiPassword}
            onChange={(e) => setApiPassword(e.target.value)}
            placeholder="Leave blank to auto-generate"
          />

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
              <span>Add Router</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* RouterOS v7 Provisioning Script Modal */}
      <Modal
        open={Boolean(scriptRouter)}
        onClose={() => setScriptRouter(null)}
        title={
          scriptRouter
            ? `RouterOS v7 Script — ${scriptRouter.name}`
            : "RouterOS v7 Provisioning Script"
        }
        description={
          scriptRouter
            ? `Paste into MikroTik Terminal or import as .rsc on ${scriptRouter.ip_address}.`
            : undefined
        }
        maxWidthClass="max-w-3xl"
      >
        <div className="space-y-4">
          {scriptLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-72 w-full" />
            </div>
          ) : scriptError ? (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300"
            >
              {scriptError}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs text-zinc-400">
                  Target: RouterOS v7.x · PPPoE + FreeRADIUS CoA + REST API
                </span>
                <div className="flex items-center gap-2">
                  <CopyButton value={scriptContent} label="Copy Script" />
                  <button
                    type="button"
                    onClick={handleDownloadRsc}
                    className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-800 hover:text-zinc-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500"
                  >
                    <Download className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    <span>Download .rsc</span>
                  </button>
                </div>
              </div>

              <pre
                tabIndex={0}
                className="max-h-[55svh] overflow-auto rounded-lg border border-zinc-800 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-200"
              >
                <code>{scriptContent}</code>
              </pre>
            </>
          )}
        </div>
      </Modal>

      {/* Delete Router Confirmation Modal */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Delete MikroTik Router?"
        description={
          deleteTarget
            ? `Permanently delete ${deleteTarget.name} (${deleteTarget.ip_address}) from Nexusgrid NOC? Estates linked to this router will need to be reassigned.`
            : ""
        }
        confirmLabel="Delete Router"
        variant="destructive"
        loading={deleting}
      />
    </div>
  );
}
