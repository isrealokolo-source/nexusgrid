"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";

interface CopyButtonProps {
  value: string;
  label?: string;
  iconOnly?: boolean;
  onCopied?: () => void;
}

export function CopyButton({
  value,
  label = "Copy",
  iconOnly = false,
  onCopied,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      onCopied?.();
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const el = document.createElement("textarea");
      el.value = value;
      el.setAttribute("readonly", "");
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopied(true);
      onCopied?.();
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  if (iconOnly) {
    return (
      <IconButton
        size="sm"
        variant="ghost"
        label={copied ? "Copied to clipboard" : `${label} to clipboard`}
        tooltip={copied ? "Copied" : label}
        icon={copied ? <Check size={14} /> : <Copy size={14} />}
        onClick={() => void handleCopy()}
      />
    );
  }

  return (
    <Button
      size="sm"
      variant="secondary"
      label={copied ? "Copied" : label}
      icon={copied ? <Check size={14} /> : <Copy size={14} />}
      onClick={() => void handleCopy()}
    />
  );
}
