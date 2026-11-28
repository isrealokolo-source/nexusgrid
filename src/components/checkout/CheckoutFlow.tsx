"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Building2,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  Wifi,
} from "lucide-react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Code } from "@astryxdesign/core/Code";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { Layout, LayoutContent } from "@astryxdesign/core/Layout";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { ScrollableArea } from "@astryxdesign/core/ScrollableArea";
import { Section } from "@astryxdesign/core/Section";
import { SelectableCard } from "@astryxdesign/core/SelectableCard";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Step, Stepper } from "@astryxdesign/core/Stepper";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { publicApi } from "@/lib/api";
import { formatNaira } from "@/lib/format";
import type { Plan, PublicLocation } from "@/types/api";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastProvider";

interface FieldErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  password?: string;
  streetAddress?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const HTML_NAME_TO_FIELD: Record<string, keyof FieldErrors> = {
  full_name: "fullName",
  email: "email",
  phone: "phone",
  password: "password",
  street_address: "streetAddress",
};

export function CheckoutFlow() {
  const toast = useToast();

  const [locations, setLocations] = useState<PublicLocation[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState<boolean>(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [locationQuery, setLocationQuery] = useState<string>("");
  const [selectedLocationId, setSelectedLocationId] = useState<number | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);

  const [fullName, setFullName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [streetAddress, setStreetAddress] = useState<string>("");

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const step1Ref = useRef<HTMLElement | null>(null);
  const step2Ref = useRef<HTMLElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  const loadCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    setCatalogError(null);
    try {
      const [locs, pls] = await Promise.all([
        publicApi.getLocations(),
        publicApi.getPlans(),
      ]);
      setLocations(Array.isArray(locs) ? locs : []);
      setPlans(Array.isArray(pls) ? pls : []);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to load coverage estates and fiber plans.";
      setCatalogError(msg);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const filteredLocations = useMemo(() => {
    const q = locationQuery.trim().toLowerCase();
    const sorted = [...locations].sort((a, b) => {
      const rank = (s: PublicLocation["status"]) =>
        s === "active" ? 0 : s === "coming_soon" ? 1 : 2;
      return rank(a.status) - rank(b.status) || a.name.localeCompare(b.name);
    });
    if (!q) return sorted;
    return sorted.filter(
      (loc) =>
        loc.name.toLowerCase().includes(q) || loc.city.toLowerCase().includes(q)
    );
  }, [locations, locationQuery]);

  const selectedLocation = useMemo(
    () =>
      locations.find(
        (l) => l.id === selectedLocationId && l.status === "active"
      ) ?? null,
    [locations, selectedLocationId]
  );

  const selectedPlan = useMemo(
    () => plans.find((p) => p.id === selectedPlanId) ?? null,
    [plans, selectedPlanId]
  );

  const totalDueKobo = selectedPlan
    ? selectedPlan.monthly_price_kobo + selectedPlan.install_fee_kobo
    : null;

  const validateFields = useCallback(
    (values: {
      fullName: string;
      email: string;
      phone: string;
      password: string;
      streetAddress: string;
    }): FieldErrors => {
      const errors: FieldErrors = {};
      if (!values.fullName.trim()) {
        errors.fullName =
          "Enter your full name as it should appear on your account.";
      }
      if (!values.email.trim()) {
        errors.email = "Enter an email address in the format you@example.com.";
      } else if (!EMAIL_REGEX.test(values.email.trim())) {
        errors.email =
          "Enter a valid email address in the format you@example.com.";
      }
      const digitsOnly = values.phone.replace(/[^\d+]/g, "");
      if (!values.phone.trim()) {
        errors.phone = "Enter a Nigerian phone number (e.g. 0801 234 5678).";
      } else if (digitsOnly.replace(/\D/g, "").length < 10) {
        errors.phone =
          "Phone number must contain at least 10 digits (e.g. 0801 234 5678).";
      }
      if (!values.password) {
        errors.password =
          "Create a portal password of at least 8 characters.";
      } else if (values.password.length < 8) {
        errors.password =
          "Portal password must be at least 8 characters long.";
      }
      if (!values.streetAddress.trim()) {
        errors.streetAddress =
          "Enter your house, flat, or street address for installation.";
      }
      return errors;
    },
    []
  );

  const handleFormBlur = (e: React.FocusEvent<HTMLFormElement>) => {
    const htmlName =
      e.target instanceof HTMLInputElement ? e.target.name : undefined;
    const field = htmlName ? HTML_NAME_TO_FIELD[htmlName] : undefined;
    if (!field) return;

    setTouched((prev) => ({ ...prev, [field]: true }));
    const nextErrors = validateFields({
      fullName,
      email,
      phone,
      password,
      streetAddress,
    });
    setFieldErrors((prev) => ({ ...prev, [field]: nextErrors[field] }));
  };

  const clearErrorOnInput = (field: keyof FieldErrors, updatedValue: string) => {
    if (!touched[field] && !fieldErrors[field]) return;
    const nextErrors = validateFields({
      fullName: field === "fullName" ? updatedValue : fullName,
      email: field === "email" ? updatedValue : email,
      phone: field === "phone" ? updatedValue : phone,
      password: field === "password" ? updatedValue : password,
      streetAddress: field === "streetAddress" ? updatedValue : streetAddress,
    });
    if (!nextErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const focusFirstInvalidControl = (errors: FieldErrors) => {
    const form = formRef.current;
    if (!form) return;
    const targetName = errors.fullName
      ? "full_name"
      : errors.email
      ? "email"
      : errors.phone
      ? "phone"
      : errors.password
      ? "password"
      : errors.streetAddress
      ? "street_address"
      : null;
    if (!targetName) return;
    const el = form.elements.namedItem(targetName);
    if (el instanceof HTMLElement) {
      el.focus();
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    setSelectionError(null);

    if (!selectedLocation) {
      const msg =
        "Select an active estate in Step 1 before proceeding to checkout.";
      setSelectionError(msg);
      toast.error("Estate required", msg);
      step1Ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    if (!selectedPlan) {
      const msg =
        "Select an NFiber speed plan in Step 2 before proceeding to checkout.";
      setSelectionError(msg);
      toast.error("Plan required", msg);
      step2Ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const errors = validateFields({
      fullName,
      email,
      phone,
      password,
      streetAddress,
    });

    setTouched({
      fullName: true,
      email: true,
      phone: true,
      password: true,
      streetAddress: true,
    });
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      focusFirstInvalidControl(errors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await publicApi.subscribe({
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        plan_id: selectedPlan.id,
        location_id: selectedLocation.id,
        street_address: streetAddress.trim(),
      });

      if (!res.checkout_url) {
        throw new Error("Checkout URL was not returned by the billing server.");
      }

      toast.success(
        "Order initialized",
        "Redirecting you to Paystack secure checkout..."
      );
      window.location.href = res.checkout_url;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to initialize subscription checkout.";
      toast.error("Checkout failed", msg);
      setSubmitting(false);
    }
  };

  const activeStepIndex = !selectedLocation ? 0 : !selectedPlan ? 1 : 2;

  return (
    <Layout height="auto" contentWidth={1120} padding={6}>
      <LayoutContent padding={0} isScrollable={false}>
        <VStack gap={6} className="ng-checkout-container">
          {/* Page Hero & Progress Stepper */}
          <Section
            variant="transparent"
            padding={0}
            paddingBlockEnd={5}
            dividers={["bottom"]}
          >
            <VStack gap={4} hAlign="start">
              <Token
                size="sm"
                color="green"
                label="Abuja Metro Fiber & Fixed Wireless Network"
                icon={
                  <StatusDot
                    variant="success"
                    label="Network live"
                    isPulsing
                  />
                }
              />

              <VStack gap={1.5} maxWidth={680}>
                <Heading level={1} textWrap="balance">
                  Subscribe to Nexusgrid NFiber
                </Heading>
                <Text color="secondary" display="block" textWrap="pretty">
                  Low-latency FTTH and dedicated wireless access engineered for
                  residential estates and offices across Abuja. Confirm estate
                  coverage, pick a speed tier, and initialize installation in
                  minutes.
                </Text>
              </VStack>

              <VStack width="100%" paddingBlockStart={1}>
                <Stepper
                  activeStep={activeStepIndex}
                  orientation="horizontal"
                  density="compact"
                  label="Subscription checkout steps"
                >
                  <Step
                    step={0}
                    label="Check Estate Availability"
                    description={
                      selectedLocation
                        ? `${selectedLocation.name}, ${selectedLocation.city}`
                        : "Select active coverage zone"
                    }
                    status={selectedLocation ? "success" : undefined}
                  />
                  <Step
                    step={1}
                    label="Select NFiber Plan"
                    description={
                      selectedPlan
                        ? `${selectedPlan.name} · ${selectedPlan.speed_profile}`
                        : "Choose speed profile"
                    }
                    status={selectedPlan ? "success" : undefined}
                  />
                  <Step
                    step={2}
                    label="Account & Installation"
                    description="Credentials & Paystack checkout"
                  />
                </Stepper>
              </VStack>
            </VStack>
          </Section>

          {/* Live Catalog Error Banner */}
          {catalogError ? (
            <Banner
              status="error"
              title="Could not load live NFiber catalog"
              description={catalogError}
              collapsible={false}
              endContent={
                <Button
                  label="Retry"
                  size="sm"
                  variant="secondary"
                  icon={<RefreshCw size={14} />}
                  onClick={() => void loadCatalog()}
                />
              }
            />
          ) : null}

          {/* Container-Aware 2-Column Checkout Grid */}
          <VStack className="ng-checkout-grid">
            {/* Left Column: Steps 1, 2, 3 */}
            <VStack gap={5} width="100%">
              {/* STEP 1: Check Estate Availability */}
              <VStack as="section" ref={step1Ref} width="100%">
                <Card padding={5} width="100%">
                  <VStack gap={4}>
                    <HStack
                      justify="between"
                      vAlign="center"
                      wrap="wrap"
                      gap={2}
                    >
                      <HStack gap={2} vAlign="center">
                        <Code>01</Code>
                        <VStack gap={0.5}>
                          <Heading level={2}>Check Estate Availability</Heading>
                          <Text type="supporting" color="secondary">
                            Select an active estate or district to confirm fiber
                            readiness.
                          </Text>
                        </VStack>
                      </HStack>
                      {selectedLocation ? (
                        <StatusBadge
                          status="active"
                          customLabel={selectedLocation.name}
                        />
                      ) : null}
                    </HStack>

                    <Divider />

                    {loadingCatalog ? (
                      <VStack gap={3}>
                        <Skeleton height={40} radius={2} index={0} />
                        <Grid columns={{ minWidth: 230, max: 2 }} gap={2}>
                          <Skeleton height={68} radius={2} index={1} />
                          <Skeleton height={68} radius={2} index={2} />
                          <Skeleton height={68} radius={2} index={3} />
                          <Skeleton height={68} radius={2} index={4} />
                        </Grid>
                      </VStack>
                    ) : locations.length === 0 ? (
                      <EmptyState
                        isCompact
                        icon={<Building2 size={24} />}
                        title="No estates available yet"
                        description="Our network engineering team has not published active coverage zones yet. Please check back soon."
                      />
                    ) : (
                      <VStack gap={3}>
                        <VStack as="search" width="100%">
                          <TextInput
                            type="search"
                            label="Search estates by name or city"
                            isLabelHidden
                            value={locationQuery}
                            onChange={setLocationQuery}
                            hasClear
                            startIcon={<Search size={16} />}
                            hasSpellCheck={false}
                            hasAutoCorrect={false}
                            enterKeyHint="search"
                            placeholder="Search estate or district (e.g. Maitama, Guzape, Wuse, Gwarinpa)..."
                            width="100%"
                          />
                        </VStack>

                        {filteredLocations.length === 0 ? (
                          <EmptyState
                            isCompact
                            title={`No estates match "${locationQuery}"`}
                            description="Try searching another Abuja estate or clear the search filter."
                            actions={
                              <Button
                                label="Clear search filter"
                                size="sm"
                                variant="secondary"
                                onClick={() => setLocationQuery("")}
                              />
                            }
                          />
                        ) : (
                          <ScrollableArea
                            label="Coverage estates"
                            axis="block"
                            overscroll="contain"
                            width="100%"
                            height={
                              filteredLocations.length > 6 ? 310 : undefined
                            }
                          >
                            <Grid
                              columns={{ minWidth: 230, max: 2 }}
                              gap={2}
                            >
                              {filteredLocations.map((loc) => {
                                const isSelectable = loc.status === "active";
                                const isSelected =
                                  selectedLocationId === loc.id && isSelectable;

                                return (
                                  <SelectableCard
                                    key={loc.id}
                                    label={`${loc.name}, ${loc.city}`}
                                    isSelected={isSelected}
                                    isDisabled={!isSelectable}
                                    variant={isSelectable ? "default" : "muted"}
                                    padding={3}
                                    onChange={() => {
                                      if (!isSelectable) return;
                                      setSelectedLocationId(loc.id);
                                      setSelectionError(null);
                                    }}
                                  >
                                    <HStack
                                      justify="between"
                                      vAlign="center"
                                      gap={2}
                                    >
                                      <VStack gap={0.5}>
                                        <Text weight="semibold" maxLines={1}>
                                          {loc.name}
                                        </Text>
                                        <Text
                                          type="supporting"
                                          color="secondary"
                                          maxLines={1}
                                        >
                                          {loc.city}
                                        </Text>
                                      </VStack>
                                      <StatusBadge
                                        status={loc.status}
                                        customLabel={
                                          loc.status === "full"
                                            ? "At Capacity"
                                            : loc.status === "coming_soon"
                                            ? "Coming Soon"
                                            : "Active"
                                        }
                                      />
                                    </HStack>
                                  </SelectableCard>
                                );
                              })}
                            </Grid>
                          </ScrollableArea>
                        )}
                      </VStack>
                    )}
                  </VStack>
                </Card>
              </VStack>

              {/* STEP 2: Select NFiber Plan */}
              <VStack as="section" ref={step2Ref} width="100%">
                <Card padding={5} width="100%">
                  <VStack gap={4}>
                    <HStack
                      justify="between"
                      vAlign="center"
                      wrap="wrap"
                      gap={2}
                    >
                      <HStack gap={2} vAlign="center">
                        <Code>02</Code>
                        <VStack gap={0.5}>
                          <Heading level={2}>Select NFiber Plan</Heading>
                          <Text type="supporting" color="secondary">
                            Unlimited data with unthrottled Abuja metro routing.
                          </Text>
                        </VStack>
                      </HStack>
                      {selectedPlan ? (
                        <Code>{selectedPlan.speed_profile}</Code>
                      ) : null}
                    </HStack>

                    <Divider />

                    {loadingCatalog ? (
                      <Grid columns={{ minWidth: 230, max: 2 }} gap={3}>
                        <Skeleton height={132} radius={2} index={0} />
                        <Skeleton height={132} radius={2} index={1} />
                        <Skeleton height={132} radius={2} index={2} />
                        <Skeleton height={132} radius={2} index={3} />
                      </Grid>
                    ) : plans.length === 0 ? (
                      <EmptyState
                        isCompact
                        icon={<Wifi size={24} />}
                        title="No subscription plans published"
                        description="Plans will appear here once configured by Nexusgrid billing operations."
                      />
                    ) : (
                      <Grid columns={{ minWidth: 230, max: 2 }} gap={3}>
                        {plans.map((plan) => {
                          const isSelected = selectedPlanId === plan.id;
                          return (
                            <SelectableCard
                              key={plan.id}
                              label={`${plan.name} (${plan.speed_profile}) — ${formatNaira(
                                plan.monthly_price_kobo
                              )} per month`}
                              isSelected={isSelected}
                              padding={4}
                              onChange={() => {
                                setSelectedPlanId(plan.id);
                                setSelectionError(null);
                              }}
                            >
                              <VStack
                                gap={3}
                                justify="between"
                                height="100%"
                              >
                                <HStack
                                  justify="between"
                                  vAlign="start"
                                  gap={2}
                                >
                                  <VStack gap={1} hAlign="start">
                                    <Heading level={3}>{plan.name}</Heading>
                                    <Code>{plan.speed_profile}</Code>
                                  </VStack>
                                  {isSelected ? (
                                    <Token
                                      size="sm"
                                      color="green"
                                      label="Selected"
                                    />
                                  ) : null}
                                </HStack>

                                <VStack gap={1.5}>
                                  <Divider />
                                  <HStack gap={1} vAlign="end">
                                    <Text
                                      type="large"
                                      weight="bold"
                                      hasTabularNumbers
                                    >
                                      {formatNaira(plan.monthly_price_kobo)}
                                    </Text>
                                    <Text type="supporting" color="secondary">
                                      / mo
                                    </Text>
                                  </HStack>
                                  <Text
                                    type="supporting"
                                    color="secondary"
                                    hasTabularNumbers
                                  >
                                    + {formatNaira(plan.install_fee_kobo)}{" "}
                                    install
                                  </Text>
                                </VStack>
                              </VStack>
                            </SelectableCard>
                          );
                        })}
                      </Grid>
                    )}
                  </VStack>
                </Card>
              </VStack>

              {/* STEP 3: Account & Installation Details */}
              <VStack as="section" width="100%">
                <Card padding={5} width="100%">
                  <VStack gap={4}>
                    <HStack gap={2} vAlign="center">
                      <Code>03</Code>
                      <VStack gap={0.5}>
                        <Heading level={2}>
                          Account &amp; Installation Details
                        </Heading>
                        <Text type="supporting" color="secondary">
                          Create your self-service credentials and specify your
                          installation premises.
                        </Text>
                      </VStack>
                    </HStack>

                    <Divider />

                    <form
                      ref={formRef}
                      id="subscribe-form"
                      method="post"
                      noValidate
                      onSubmit={(e) => void handleSubmit(e)}
                      onBlurCapture={handleFormBlur}
                    >
                      <FormLayout>
                        <TextInput
                          label="Full Name"
                          htmlName="full_name"
                          isRequired
                          autoComplete="name"
                          enterKeyHint="next"
                          value={fullName}
                          onChange={(val) => {
                            setFullName(val);
                            clearErrorOnInput("fullName", val);
                          }}
                          status={
                            fieldErrors.fullName
                              ? { type: "error", message: fieldErrors.fullName }
                              : undefined
                          }
                          statusVariant="detached"
                          placeholder="Amina Ibrahim"
                          width="100%"
                        />

                        <Grid columns={{ minWidth: 230, max: 2 }} gap={3}>
                          <TextInput
                            type="email"
                            label="Email Address"
                            description="For payment receipts & portal sign-in"
                            htmlName="email"
                            isRequired
                            autoComplete="email"
                            hasSpellCheck={false}
                            hasAutoCorrect={false}
                            autoCapitalize="none"
                            enterKeyHint="next"
                            value={email}
                            onChange={(val) => {
                              setEmail(val);
                              clearErrorOnInput("email", val);
                            }}
                            status={
                              fieldErrors.email
                                ? { type: "error", message: fieldErrors.email }
                                : undefined
                            }
                            statusVariant="detached"
                            placeholder="amina@example.com"
                            width="100%"
                          />

                          <TextInput
                            type="tel"
                            label="Phone Number"
                            description="Nigerian format, e.g. 0801 234 5678"
                            htmlName="phone"
                            isRequired
                            autoComplete="tel"
                            inputMode="tel"
                            enterKeyHint="next"
                            value={phone}
                            onChange={(val) => {
                              setPhone(val);
                              clearErrorOnInput("phone", val);
                            }}
                            status={
                              fieldErrors.phone
                                ? { type: "error", message: fieldErrors.phone }
                                : undefined
                            }
                            statusVariant="detached"
                            placeholder="0801 234 5678"
                            width="100%"
                          />
                        </Grid>

                        <PasswordInput
                          label="Portal Password"
                          description="Used to log into your NFiber customer dashboard (minimum 8 characters)"
                          htmlName="password"
                          isRequired
                          autoComplete="new-password"
                          enterKeyHint="next"
                          value={password}
                          onChange={(val) => {
                            setPassword(val);
                            clearErrorOnInput("password", val);
                          }}
                          errorMessage={fieldErrors.password}
                          placeholder="Minimum 8 characters"
                        />

                        <TextInput
                          label="Street / House / Flat Address"
                          description="Include house number, street, block, or flat for our fiber splice crew"
                          htmlName="street_address"
                          isRequired
                          autoComplete="street-address"
                          enterKeyHint="done"
                          value={streetAddress}
                          onChange={(val) => {
                            setStreetAddress(val);
                            clearErrorOnInput("streetAddress", val);
                          }}
                          status={
                            fieldErrors.streetAddress
                              ? {
                                  type: "error",
                                  message: fieldErrors.streetAddress,
                                }
                              : undefined
                          }
                          statusVariant="detached"
                          placeholder="House 12B, Danube Close, Flat 3"
                          width="100%"
                        />
                      </FormLayout>
                    </form>
                  </VStack>
                </Card>
              </VStack>
            </VStack>

            {/* Right Column: Sticky Order Summary */}
            <VStack as="aside" gap={3} width="100%" className="ng-checkout-rail">
              <Card padding={5} width="100%">
                <VStack gap={4}>
                  <VStack gap={0.5}>
                    <Heading level={2}>Order Summary</Heading>
                    <Text type="supporting" color="secondary">
                      First month subscription + fiber ONT installation.
                    </Text>
                  </VStack>

                  <Divider />

                  <MetadataList>
                    <MetadataListItem label="Selected Estate">
                      {selectedLocation ? (
                        <VStack gap={0.5}>
                          <Text weight="medium">{selectedLocation.name}</Text>
                          <Text type="supporting" color="secondary">
                            {selectedLocation.city}
                          </Text>
                        </VStack>
                      ) : (
                        <Text color="secondary">Not selected</Text>
                      )}
                    </MetadataListItem>

                    <MetadataListItem label="Selected Plan">
                      {selectedPlan ? (
                        <VStack gap={0.5} hAlign="start">
                          <Text weight="medium">{selectedPlan.name}</Text>
                          <Code>{selectedPlan.speed_profile}</Code>
                        </VStack>
                      ) : (
                        <Text color="secondary">Not selected</Text>
                      )}
                    </MetadataListItem>

                    <MetadataListItem label="Monthly Fee">
                      <Text weight="medium" hasTabularNumbers>
                        {selectedPlan
                          ? formatNaira(selectedPlan.monthly_price_kobo)
                          : "—"}
                      </Text>
                    </MetadataListItem>

                    <MetadataListItem label="Installation Fee">
                      <Text weight="medium" hasTabularNumbers>
                        {selectedPlan
                          ? formatNaira(selectedPlan.install_fee_kobo)
                          : "—"}
                      </Text>
                    </MetadataListItem>
                  </MetadataList>

                  <Divider />

                  <HStack justify="between" vAlign="center" gap={3}>
                    <Text weight="semibold">Total Due Today</Text>
                    <Text
                      type="large"
                      weight="bold"
                      color="accent"
                      hasTabularNumbers
                    >
                      {totalDueKobo !== null ? formatNaira(totalDueKobo) : "₦0"}
                    </Text>
                  </HStack>

                  {selectionError ? (
                    <Banner
                      status="warning"
                      title="Selection incomplete"
                      description={selectionError}
                      collapsible={false}
                    />
                  ) : null}

                  <Button
                    type="submit"
                    form="subscribe-form"
                    variant="primary"
                    size="lg"
                    width="100%"
                    isLoading={submitting}
                    isDisabled={loadingCatalog}
                    label={
                      totalDueKobo !== null
                        ? `Proceed to Paystack Checkout (${formatNaira(totalDueKobo)})`
                        : "Proceed to Paystack Checkout"
                    }
                    endContent={<Icon icon={ArrowRight} size="sm" />}
                  />

                  <HStack gap={1.5} vAlign="center" justify="center">
                    <Icon icon={Lock} size="xsm" color="secondary" />
                    <Text type="supporting" color="secondary">
                      Secured by Paystack · Card, Transfer &amp; USSD
                    </Text>
                  </HStack>
                </VStack>
              </Card>

              <Card variant="muted" padding={4} width="100%">
                <HStack gap={2} vAlign="start">
                  <Icon icon={ShieldCheck} size="sm" color="success" />
                  <VStack gap={0.5}>
                    <Text weight="semibold">What happens next?</Text>
                    <Text type="supporting" color="secondary">
                      Once payment is confirmed, your NFiber account and PPPoE
                      credentials are provisioned immediately and our Abuja
                      field crew schedules your ONT installation.
                    </Text>
                  </VStack>
                </HStack>
              </Card>
            </VStack>
          </VStack>
        </VStack>
      </LayoutContent>
    </Layout>
  );
}
