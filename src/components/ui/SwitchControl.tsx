"use client";

import React, { useEffect, useState } from "react";

interface SwitchControlProps {
  id: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  ariaDescribedBy?: string;
}

/**
 * Uses native <input type="checkbox" switch> where supported (Safari 17.4+),
 * and enhances with role="switch" + flat pill track styling in browsers without native switch support.
 */
export function SwitchControl({
  id,
  checked,
  disabled = false,
  onChange,
  ariaDescribedBy,
}: SwitchControlProps) {
  const [nativeSwitch, setNativeSwitch] = useState(false);

  useEffect(() => {
    if (typeof HTMLInputElement !== "undefined") {
      setNativeSwitch("switch" in HTMLInputElement.prototype);
    }
  }, []);

  const switchAttr = { switch: "" } as Record<string, string>;

  return (
    <input
      id={id}
      type="checkbox"
      {...switchAttr}
      role={nativeSwitch ? undefined : "switch"}
      aria-checked={nativeSwitch ? undefined : checked}
      aria-describedby={ariaDescribedBy}
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.currentTarget.checked)}
      className={nativeSwitch ? "h-5 w-9" : "ng-switch-fallback"}
    />
  );
}
