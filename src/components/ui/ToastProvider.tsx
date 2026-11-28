"use client";

import React, { createContext, useCallback, useContext, useMemo } from "react";
import { useToast as useAstryxToast } from "@astryxdesign/core/Toast";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

export type ToastVariant = "success" | "error" | "info";

export interface ToastOptionsInput {
  title: string;
  description?: string;
  variant: ToastVariant;
  uniqueID?: string;
}

interface ToastContextValue {
  toast: (options: ToastOptionsInput) => void;
  success: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
  info: (title: string, description?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const showAstryxToast = useAstryxToast();

  const toast = useCallback(
    ({ title, description, variant, uniqueID }: ToastOptionsInput) => {
      const body = description ? (
        <VStack gap={0.5}>
          <Text weight="semibold" color="inherit">
            {title}
          </Text>
          <Text type="supporting" color="inherit">
            {description}
          </Text>
        </VStack>
      ) : (
        <Text weight="medium" color="inherit">
          {title}
        </Text>
      );

      showAstryxToast({
        body,
        type: variant === "error" ? "error" : "info",
        isAutoHide: variant !== "error",
        autoHideDuration: 5000,
        uniqueID: uniqueID ?? `${variant}:${title}`,
      });
    },
    [showAstryxToast]
  );

  const success = useCallback(
    (title: string, description?: string) =>
      toast({ title, description, variant: "success" }),
    [toast]
  );

  const error = useCallback(
    (title: string, description?: string) =>
      toast({ title, description, variant: "error" }),
    [toast]
  );

  const info = useCallback(
    (title: string, description?: string) =>
      toast({ title, description, variant: "info" }),
    [toast]
  );

  const value = useMemo(
    () => ({ toast, success, error, info }),
    [toast, success, error, info]
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}
