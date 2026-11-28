"use client";

import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { InputGroup } from "@astryxdesign/core/InputGroup";
import { TextInput } from "@astryxdesign/core/TextInput";

interface PasswordInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  htmlName?: string;
  placeholder?: string;
  description?: string;
  errorMessage?: string;
  isRequired?: boolean;
  isOptional?: boolean;
  isDisabled?: boolean;
  autoComplete?: string;
  enterKeyHint?: "enter" | "done" | "go" | "next" | "previous" | "search" | "send";
  hasAutoFocus?: boolean;
}

export function PasswordInput({
  label,
  value,
  onChange,
  htmlName,
  placeholder,
  description,
  errorMessage,
  isRequired = false,
  isOptional = false,
  isDisabled = false,
  autoComplete,
  enterKeyHint,
  hasAutoFocus = false,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <InputGroup
      label={label}
      description={description}
      isRequired={isRequired}
      isOptional={isOptional}
      isDisabled={isDisabled}
      status={errorMessage ? { type: "error", message: errorMessage } : undefined}
    >
      <TextInput
        type={visible ? "text" : "password"}
        label={label}
        isLabelHidden
        value={value}
        onChange={(val) => onChange(val)}
        htmlName={htmlName}
        placeholder={placeholder}
        autoComplete={autoComplete}
        enterKeyHint={enterKeyHint}
        hasAutoFocus={hasAutoFocus}
        hasSpellCheck={false}
        hasAutoCorrect={false}
        autoCapitalize="none"
        width="100%"
      />
      <Button
        isIconOnly
        variant="secondary"
        label={visible ? "Hide password" : "Show password"}
        tooltip={visible ? "Hide password" : "Show password"}
        icon={visible ? <EyeOff size={16} /> : <Eye size={16} />}
        onClick={() => setVisible((prev) => !prev)}
      />
    </InputGroup>
  );
}
