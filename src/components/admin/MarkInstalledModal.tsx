"use client";

import React, { useState } from "react";
import { Loader2 } from "lucide-react";
import { adminApi } from "@/lib/api";
import type { AdminSubscriber } from "@/types/api";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";

interface MarkInstalledModalProps {
  subscriber: AdminSubscriber | null;
  onClose: () => void;
  onSuccess: () => Promise<void> | void;
}

export function MarkInstalledModal({
  subscriber,
  onClose,
  onSuccess,
}: MarkInstalledModalProps) {
  const toast = useToast();
  const [ontSerial, setOntSerial] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);

  const handleClose = () => {
    if (submitting) return;
    setOntSerial("");
    setFieldError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!subscriber || submitting) return;

    const cleaned = ontSerial.trim();
    if (!cleaned) {
      setFieldError("Enter the provisioned ONT serial number.");
      return;
    }

    setSubmitting(true);
    setFieldError(null);
    try {
      await adminApi.markInstalled(subscriber.id, { ont_serial: cleaned });
      setOntSerial("");
      onClose();
      toast.success(
        "Installation completed",
        `${subscriber.full_name} marked installed with ONT ${cleaned}.`
      );
      await onSuccess();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to mark subscriber installed.";
      setFieldError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(subscriber)}
      onClose={handleClose}
      title="Mark Fiber Installation Complete"
      description={
        subscriber
          ? `Record the deployed ONT serial number for ${subscriber.full_name} (${subscriber.pppoe_username}).`
          : undefined
      }
      maxWidthClass="max-w-md"
      preventClose={submitting}
    >
      {subscriber ? (
        <form method="post" onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-xs text-zinc-400">
            <p className="font-medium text-zinc-200">{subscriber.location_name ?? "Estate"}</p>
            <p className="mt-0.5">{subscriber.street_address ?? "No street address provided"}</p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="ont-serial-input" className="text-sm font-medium text-zinc-200">
              ONT Serial Number <span aria-hidden="true" className="text-rose-400">*</span>
            </label>
            <span id="ont-serial-hint" className="text-xs text-zinc-400">
              Printed on the optical network terminal label (e.g. HWTC48A91B2C)
            </span>
            <input
              id="ont-serial-input"
              name="ont_serial"
              type="text"
              autoFocus
              required
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="characters"
              value={ontSerial}
              onChange={(e) => {
                setOntSerial(e.target.value);
                if (fieldError) setFieldError(null);
              }}
              aria-invalid={fieldError ? "true" : "false"}
              aria-describedby={fieldError ? "ont-serial-hint ont-serial-err" : "ont-serial-hint"}
              placeholder="HWTC12345678"
              className="ng-input min-h-[44px] w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 font-mono text-base text-zinc-50 placeholder:text-zinc-600 focus:border-zinc-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 sm:text-sm"
            />
            {fieldError ? (
              <p id="ont-serial-err" className="text-xs text-rose-400">
                {fieldError}
              </p>
            ) : null}
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-zinc-800 pt-4">
            <button
              type="button"
              disabled={submitting}
              onClick={handleClose}
              className="min-h-[40px] rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800 hover:text-zinc-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              <span>Confirm Installation</span>
            </button>
          </div>
        </form>
      ) : null}
    </Modal>
  );
}
