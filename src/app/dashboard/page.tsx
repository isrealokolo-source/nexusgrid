"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CreditCard,
  LogOut,
  RefreshCw,
  Router,
} from "lucide-react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { Code } from "@astryxdesign/core/Code";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout";
import { Link } from "@astryxdesign/core/Link";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import {
  CUSTOMER_UNAUTH_EVENT,
  clearCustomerToken,
  customerApi,
  getCustomerToken,
} from "@/lib/api";
import { formatDate, formatNaira } from "@/lib/format";
import type { CustomerProfile } from "@/types/api";
import { PublicShell } from "@/components/PublicNavbar";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastProvider";

export default function CustomerDashboardPage() {
  const toast = useToast();

  const [initializing, setInitializing] = useState<boolean>(true);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Login form state
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [loggingIn, setLoggingIn] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Auto-pay mutation state
  const [updatingAutoPay, setUpdatingAutoPay] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const fetchProfile = useCallback(async (isSilentRefresh = false) => {
    if (isSilentRefresh) {
      setRefreshing(true);
    } else {
      setInitializing(true);
    }
    setLoadError(null);

    try {
      const data = await customerApi.getMe();
      setProfile(data);
    } catch (err) {
      const tokenStillPresent = Boolean(getCustomerToken());
      if (tokenStillPresent) {
        setLoadError(
          err instanceof Error
            ? err.message
            : "Failed to load your account details."
        );
      } else {
        setProfile(null);
      }
    } finally {
      setInitializing(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const token = getCustomerToken();
    if (!token) {
      setInitializing(false);
      return;
    }
    void fetchProfile(false);
  }, [fetchProfile]);

  useEffect(() => {
    const onUnauthorized = () => {
      setProfile(null);
      setLoadError(null);
      setInitializing(false);
    };
    window.addEventListener(CUSTOMER_UNAUTH_EVENT, onUnauthorized);
    return () =>
      window.removeEventListener(CUSTOMER_UNAUTH_EVENT, onUnauthorized);
  }, []);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loggingIn) return;

    setLoginError(null);
    if (!email.trim() || !password) {
      setLoginError("Enter both your email address and portal password.");
      return;
    }

    setLoggingIn(true);
    try {
      await customerApi.login({
        email: email.trim(),
        password,
      });
      const me = await customerApi.getMe();
      setProfile(me);
      setPassword("");
      toast.success("Signed in", `Welcome back, ${me.full_name}.`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Invalid email or password.";
      setLoginError(msg);
      toast.error("Sign-in failed", msg);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    clearCustomerToken();
    setProfile(null);
    setLoadError(null);
    toast.info("Signed out", "You have signed out of your customer portal.");
  };

  const handleToggleAutoPay = async (nextEnabled: boolean) => {
    if (!profile || updatingAutoPay) return;
    const previousEnabled = profile.auto_pay_enabled;

    // Optimistic UI update
    setProfile({ ...profile, auto_pay_enabled: nextEnabled });
    setUpdatingAutoPay(true);

    try {
      const res = await customerApi.updateAutoPay(nextEnabled);
      setProfile((curr) =>
        curr ? { ...curr, auto_pay_enabled: res.auto_pay_enabled } : curr
      );
      toast.success(
        res.auto_pay_enabled ? "Auto-Pay enabled" : "Auto-Pay disabled",
        res.auto_pay_enabled
          ? "Recurring monthly renewals will be charged automatically on your billing date."
          : "Automatic recurring billing has been turned off."
      );
    } catch (err) {
      // Rollback on error
      setProfile((curr) =>
        curr ? { ...curr, auto_pay_enabled: previousEnabled } : curr
      );
      const msg =
        err instanceof Error
          ? err.message
          : "Could not update Auto-Pay preference.";
      toast.error("Auto-Pay update failed", msg);
    } finally {
      setUpdatingAutoPay(false);
    }
  };

  return (
    <PublicShell>
      {initializing ? (
        <Layout height="auto" contentWidth={1040} padding={6}>
          <LayoutContent padding={0} isScrollable={false}>
            <VStack gap={5}>
              <HStack justify="between" vAlign="center" wrap="wrap" gap={3}>
                <VStack gap={1.5}>
                  <Skeleton width={220} height={28} radius={2} index={0} />
                  <Skeleton width={160} height={18} radius={2} index={1} />
                </VStack>
                <HStack gap={2}>
                  <Skeleton width={88} height={26} radius="rounded" index={2} />
                  <Skeleton width={104} height={26} radius="rounded" index={3} />
                  <Skeleton width={84} height={32} radius={2} index={4} />
                </HStack>
              </HStack>
              <Divider />
              <Grid columns={{ minWidth: 340, max: 2 }} gap={5}>
                <Skeleton height={272} radius={3} index={5} />
                <Skeleton height={272} radius={3} index={6} />
              </Grid>
            </VStack>
          </LayoutContent>
        </Layout>
      ) : loadError && !profile ? (
        <Center minHeight="68dvh" padding={6}>
          <Card width="100%" maxWidth={440} padding={6}>
            <EmptyState
              headingLevel={1}
              icon={<AlertCircle size={28} />}
              title="Unable to load dashboard"
              description={loadError}
              actions={
                <HStack gap={2} justify="center" wrap="wrap">
                  <Button
                    label="Retry"
                    variant="primary"
                    icon={<RefreshCw size={14} />}
                    onClick={() => void fetchProfile(false)}
                  />
                  <Button
                    label="Sign out"
                    variant="secondary"
                    onClick={handleLogout}
                  />
                </HStack>
              }
            />
          </Card>
        </Center>
      ) : !profile ? (
        /* Unauthenticated State: Centered Login Card */
        <Center minHeight="74dvh" padding={6}>
          <Card width="100%" maxWidth={420} padding={6}>
            <VStack gap={5}>
              <VStack gap={1.5} hAlign="start">
                <Token
                  size="sm"
                  color="green"
                  label="NFiber Self-Service"
                  icon={<StatusDot variant="success" label="Active" />}
                />
                <Heading level={1}>Customer Portal</Heading>
                <Text color="secondary">
                  Sign in to view your NFiber connection, PPPoE credentials, and
                  billing preferences.
                </Text>
              </VStack>

              {loginError ? (
                <Banner
                  status="error"
                  title="Authentication error"
                  description={loginError}
                  collapsible={false}
                />
              ) : null}

              <form method="post" onSubmit={(e) => void handleLogin(e)}>
                <FormLayout>
                  <TextInput
                    type="email"
                    label="Email Address"
                    htmlName="email"
                    isRequired
                    autoComplete="username"
                    hasSpellCheck={false}
                    hasAutoCorrect={false}
                    autoCapitalize="none"
                    enterKeyHint="next"
                    value={email}
                    onChange={setEmail}
                    placeholder="you@example.com"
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
                    placeholder="Enter your portal password"
                  />

                  <Button
                    type="submit"
                    label="Sign In"
                    variant="primary"
                    size="lg"
                    width="100%"
                    isLoading={loggingIn}
                  />
                </FormLayout>
              </form>

              <Divider />

              <HStack gap={1.5} justify="center" vAlign="center" wrap="wrap">
                <Text type="supporting" color="secondary">
                  New to NFiber?
                </Text>
                <Link href="/" weight="semibold" isStandalone size="sm">
                  Order Fiber
                </Link>
              </HStack>
            </VStack>
          </Card>
        </Center>
      ) : (
        /* Authenticated State: Self-Service Bento Dashboard */
        <Layout
          height="auto"
          contentWidth={1040}
          padding={6}
          header={
            <LayoutHeader hasDivider padding={0} paddingBlockEnd={4}>
              <HStack justify="between" vAlign="center" wrap="wrap" gap={3}>
                <VStack gap={0.5}>
                  <Heading level={1}>{profile.full_name}</Heading>
                  <Text color="secondary">{profile.email}</Text>
                </VStack>

                <HStack gap={2} vAlign="center" wrap="wrap">
                  <HStack gap={1.5} vAlign="center">
                    <Text type="supporting" color="secondary">
                      Account:
                    </Text>
                    <StatusBadge status={profile.status} />
                  </HStack>

                  <HStack gap={1.5} vAlign="center">
                    <Text type="supporting" color="secondary">
                      Install:
                    </Text>
                    <StatusBadge status={profile.install_status} />
                  </HStack>

                  <IconButton
                    label="Refresh account status"
                    tooltip="Refresh status"
                    variant="secondary"
                    size="sm"
                    isLoading={refreshing}
                    icon={<RefreshCw size={15} />}
                    onClick={() => void fetchProfile(true)}
                  />

                  <Button
                    label="Logout"
                    variant="secondary"
                    size="sm"
                    icon={<LogOut size={15} />}
                    onClick={handleLogout}
                  />
                </HStack>
              </HStack>
            </LayoutHeader>
          }
          content={
            <LayoutContent padding={0} isScrollable={false}>
              <VStack gap={5} paddingBlockStart={5}>
                {/* Contextual Alert Banners */}
                {profile.status === "suspended" ? (
                  <Banner
                    status="error"
                    title="Service Paused — Billing Renewal Required"
                    description="Your NFiber PPPoE session is currently suspended due to an overdue billing cycle. Enable Auto-Pay with an active card or contact Nexusgrid Billing Support to restore high-speed access immediately."
                    collapsible={false}
                  />
                ) : null}

                {profile.install_status === "pending_install" ? (
                  <Banner
                    status="warning"
                    title="Fiber Installation Pending Scheduling"
                    description={`Your subscription order and payment have been logged. Our Abuja field engineering team will call ${profile.phone} to schedule your drop cable and ONT installation.`}
                    collapsible={false}
                  />
                ) : null}

                {/* 2-Column Bento Grid */}
                <Grid columns={{ minWidth: 340, max: 2 }} gap={5}>
                  {/* Card 1: Plan & Billing */}
                  <Card padding={5} height="100%">
                    <VStack gap={4} justify="between" height="100%">
                      <VStack gap={4}>
                        <HStack justify="between" vAlign="center" gap={2}>
                          <HStack gap={2} vAlign="center">
                            <Icon
                              icon={CreditCard}
                              size="sm"
                              color="secondary"
                            />
                            <Heading level={2}>Plan &amp; Billing</Heading>
                          </HStack>
                          {profile.speed_profile ? (
                            <Code>{profile.speed_profile}</Code>
                          ) : null}
                        </HStack>

                        <Divider />

                        <MetadataList>
                          <MetadataListItem label="Subscribed Plan">
                            <Text weight="semibold">
                              {profile.plan_name ?? "—"}
                            </Text>
                          </MetadataListItem>

                          <MetadataListItem label="Monthly Rate">
                            <Text weight="semibold" hasTabularNumbers>
                              {profile.monthly_price_kobo !== null &&
                              profile.monthly_price_kobo !== undefined
                                ? `${formatNaira(
                                    profile.monthly_price_kobo
                                  )} / mo`
                                : "—"}
                            </Text>
                          </MetadataListItem>

                          <MetadataListItem label="Next Billing Date">
                            <Text weight="medium" hasTabularNumbers>
                              {formatDate(profile.next_billing_date)}
                            </Text>
                          </MetadataListItem>
                        </MetadataList>
                      </VStack>

                      <VStack gap={3}>
                        <Divider />
                        <Switch
                          label="Automatic Renewal (Auto-Pay)"
                          description="Automatically renew your monthly subscription via Paystack authorization."
                          value={profile.auto_pay_enabled}
                          onChange={(checked) =>
                            void handleToggleAutoPay(checked)
                          }
                          isLoading={updatingAutoPay}
                          isDisabled={updatingAutoPay}
                          labelPosition="start"
                          labelSpacing="spread"
                          width="100%"
                        />
                      </VStack>
                    </VStack>
                  </Card>

                  {/* Card 2: Connection & Premises */}
                  <Card padding={5} height="100%">
                    <VStack gap={4} justify="between" height="100%">
                      <VStack gap={4}>
                        <HStack gap={2} vAlign="center">
                          <Icon icon={Router} size="sm" color="secondary" />
                          <Heading level={2}>Connection &amp; Premises</Heading>
                        </HStack>

                        <Divider />

                        <MetadataList>
                          <MetadataListItem label="Estate / Location">
                            <Text weight="medium">
                              {profile.location_name ?? "—"}
                            </Text>
                          </MetadataListItem>

                          <MetadataListItem label="Street Address">
                            <Text>{profile.street_address ?? "—"}</Text>
                          </MetadataListItem>

                          <MetadataListItem label="Phone Number">
                            <Text type="code" hasTabularNumbers>
                              {profile.phone || "—"}
                            </Text>
                          </MetadataListItem>
                        </MetadataList>
                      </VStack>

                      <VStack gap={2}>
                        <Divider />
                        <Text type="label" color="secondary">
                          PPPoE Username
                        </Text>
                        <CodeBlock
                          code={profile.pppoe_username}
                          hasLanguageLabel={false}
                          hasCopyButton
                          size="sm"
                          width="100%"
                          onCopy={() =>
                            toast.success(
                              "PPPoE username copied",
                              `${profile.pppoe_username} copied to clipboard.`
                            )
                          }
                        />
                      </VStack>
                    </VStack>
                  </Card>
                </Grid>
              </VStack>
            </LayoutContent>
          }
        />
      )}
    </PublicShell>
  );
}
