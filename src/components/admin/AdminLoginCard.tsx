"use client";

import React, { useState } from "react";
import { AppShell } from "@astryxdesign/core/AppShell";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { Code } from "@astryxdesign/core/Code";
import { Divider } from "@astryxdesign/core/Divider";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { adminApi } from "@/lib/api";
import type { AdminProfile } from "@/types/api";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useToast } from "@/components/ui/ToastProvider";

interface AdminLoginCardProps {
  onAuthenticated: (profile: AdminProfile) => void;
}

export function AdminLoginCard({ onAuthenticated }: AdminLoginCardProps) {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    setErrorMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg("Enter your NOC staff email and password.");
      return;
    }

    setSubmitting(true);
    try {
      await adminApi.login({
        email: email.trim(),
        password,
      });
      const me = await adminApi.getMe();
      toast.success(
        "NOC session active",
        `Signed in as ${me.full_name} (${me.role}).`
      );
      onAuthenticated(me);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Invalid admin credentials.";
      setErrorMsg(msg);
      toast.error("NOC authentication failed", msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell variant="section" height="fill">
      <Center minHeight="100dvh" padding={6}>
        <Card width="100%" maxWidth={420} padding={6}>
          <VStack gap={5}>
            <VStack gap={1.5} hAlign="start">
              <HStack gap={2} vAlign="center">
                <Token
                  size="sm"
                  color="green"
                  label="Nexusgrid NOC"
                  icon={<StatusDot variant="success" label="NOC" isPulsing />}
                />
                <Code>ADMIN</Code>
              </HStack>

              <Heading level={1}>Operations Console</Heading>
              <Text color="secondary">
                Sign in with your operations credentials to manage subscribers,
                Abuja estates, and MikroTik NAS routers.
              </Text>
            </VStack>

            {errorMsg ? (
              <Banner
                status="error"
                title="Authentication error"
                description={errorMsg}
                collapsible={false}
              />
            ) : null}

            <form method="post" onSubmit={(e) => void handleSubmit(e)}>
              <FormLayout>
                <TextInput
                  type="email"
                  label="Staff Email"
                  htmlName="email"
                  isRequired
                  autoComplete="username"
                  hasSpellCheck={false}
                  hasAutoCorrect={false}
                  autoCapitalize="none"
                  enterKeyHint="next"
                  value={email}
                  onChange={setEmail}
                  placeholder="noc@nexusgrid.com.ng"
                  width="100%"
                />

                <PasswordInput
                  label="Password"
                  htmlName="password"
                  isRequired
                  autoComplete="current-password"
                  enterKeyHint="done"
                  value={password}
                  onChange={setPassword}
                  placeholder="Enter NOC password"
                />

                <Button
                  type="submit"
                  label="Sign In to NOC"
                  variant="primary"
                  size="lg"
                  width="100%"
                  isLoading={submitting}
                />
              </FormLayout>
            </form>

            <Divider />

            <HStack justify="center" vAlign="center">
              <Link href="/" color="secondary" isStandalone size="sm">
                Back to Nexusgrid NFiber checkout
              </Link>
            </HStack>
          </VStack>
        </Card>
      </Center>
    </AppShell>
  );
}
