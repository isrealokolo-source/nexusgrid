"use client";

import React, { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { adminApi } from "@/lib/api";
import type { AdminSubscriber } from "@/types/api";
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
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to mark subscriber installed.";
      setFieldError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      isOpen={Boolean(subscriber)}
      onOpenChange={(open) => {
        if (!open) handleClose();
      }}
      width={440}
      purpose={submitting ? "required" : "form"}
      padding={5}
    >
      <DialogHeader
        title="Mark Fiber Installation Complete"
        subtitle={
          subscriber
            ? `${subscriber.full_name} · ${subscriber.pppoe_username}`
            : undefined
        }
        onOpenChange={
          submitting
            ? undefined
            : (open) => {
                if (!open) handleClose();
              }
        }
      />

      {subscriber ? (
        <VStack gap={4} paddingBlockStart={4}>
          <Card variant="muted" padding={3} width="100%">
            <VStack gap={0.5}>
              <Text weight="semibold">
                {subscriber.location_name ?? "Assigned Estate"}
              </Text>
              <Text type="supporting" color="secondary">
                {subscriber.street_address ?? "No street address provided"}
              </Text>
            </VStack>
          </Card>

          <form method="post" onSubmit={(e) => void handleSubmit(e)}>
            <FormLayout>
              <TextInput
                label="ONT Serial Number"
                description="Printed on the optical network terminal label (e.g. HWTC48A91B2C)"
                htmlName="ont_serial"
                isRequired
                hasAutoFocus
                hasSpellCheck={false}
                hasAutoCorrect={false}
                autoCapitalize="characters"
                value={ontSerial}
                onChange={(val) => {
                  setOntSerial(val);
                  if (fieldError) setFieldError(null);
                }}
                status={
                  fieldError
                    ? { type: "error", message: fieldError }
                    : undefined
                }
                statusVariant="detached"
                placeholder="HWTC12345678"
                width="100%"
              />

              <HStack justify="end" gap={2} paddingBlockStart={2}>
                <Button
                  label="Cancel"
                  variant="secondary"
                  isDisabled={submitting}
                  onClick={handleClose}
                />
                <Button
                  type="submit"
                  label="Confirm Installation"
                  variant="primary"
                  isLoading={submitting}
                />
              </HStack>
            </FormLayout>
          </form>
        </VStack>
      ) : null}
    </Dialog>
  );
}
