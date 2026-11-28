"use client";

import React, { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

interface PasswordInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  id: string;
  label: string;
  hint?: string;
  errorMessage?: string;
}

export function PasswordInput({
  id,
  label,
  hint,
  errorMessage,
  required,
  className = "",
  ...rest
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const hintId = useId();
  const warnId = useId();
  const errorId = useId();

  const describedBy = [
    hint ? hintId : null,
    errorMessage ? errorId : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-zinc-200">
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-1 text-rose-400">
            *
          </span>
        ) : null}
      </label>

      {hint ? (
        <span id={hintId} className="text-xs text-zinc-400">
          {hint}
        </span>
      ) : null}

      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          required={required}
          aria-invalid={errorMessage ? "true" : "false"}
          aria-describedby={describedBy || undefined}
          className={`ng-input min-h-[44px] w-full rounded-lg border ${
            errorMessage ? "border-rose-500" : "border-zinc-800"
          } bg-zinc-950 py-2.5 pl-3.5 pr-11 text-base text-zinc-50 placeholder:text-zinc-500 transition-colors focus:border-zinc-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-emerald-500 sm:text-sm ${className}`}
          {...rest}
        />
        <button
          type="button"
          aria-pressed={visible}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-describedby={warnId}
          onClick={() => setVisible((prev) => !prev)}
          className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
        <span id={warnId} className="visually-hidden">
          Warning: this will display your password on the screen.
        </span>
      </div>

      {errorMessage ? (
        <p id={errorId} className="text-xs text-rose-400">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
