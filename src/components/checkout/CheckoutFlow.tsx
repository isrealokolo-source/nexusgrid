"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Check,
  Loader2,
  Lock,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Wifi,
} from "lucide-react";
import { publicApi } from "@/lib/api";
import { formatNaira } from "@/lib/format";
import type { Plan, PublicLocation } from "@/types/api";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Skeleton } from "@/components/ui/Skeleton";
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
  const fullNameRef = useRef<HTMLInputElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const phoneRef = useRef<HTMLInputElement | null>(null);
  const passwordRef = useRef<HTMLInputElement | null>(null);
  const addressRef = useRef<HTMLInputElement | null>(null);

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
        err instanceof Error ? err.message : "Failed to load coverage estates and fiber plans.";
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
    () => locations.find((l) => l.id === selectedLocationId && l.status === "active") ?? null,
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
        errors.fullName = "Enter your full name as it should appear on your account.";
      }
      if (!values.email.trim()) {
        errors.email = "Enter an email address in the format you@example.com.";
      } else if (!EMAIL_REGEX.test(values.email.trim())) {
        errors.email = "Enter a valid email address in the format you@example.com.";
      }
      const digitsOnly = values.phone.replace(/[^\d+]/g, "");
      if (!values.phone.trim()) {
        errors.phone = "Enter a Nigerian phone number (e.g. 0801 234 5678).";
      } else if (digitsOnly.replace(/\D/g, "").length < 10) {
        errors.phone = "Phone number must contain at least 10 digits (e.g. 0801 234 5678).";
      }
      if (!values.password) {
        errors.password = "Create a portal password of at least 8 characters.";
      } else if (values.password.length < 8) {
        errors.password = "Portal password must be at least 8 characters long.";
      }
      if (!values.streetAddress.trim()) {
        errors.streetAddress = "Enter your house, flat, or street address for installation.";
      }
      return errors;
    },
    []
  );

  const handleBlur = (field: keyof FieldErrors) => {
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

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    setSelectionError(null);

    if (!selectedLocation) {
      const msg = "Select an active estate in Step 1 before proceeding to checkout.";
      setSelectionError(msg);
      toast.error("Estate required", msg);
      step1Ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    if (!selectedPlan) {
      const msg = "Select an NFiber speed plan in Step 2 before proceeding to checkout.";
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
      if (errors.fullName) fullNameRef.current?.focus();
      else if (errors.email) emailRef.current?.focus();
      else if (errors.phone) phoneRef.current?.focus();
      else if (errors.password) passwordRef.current?.focus();
      else if (errors.streetAddress) addressRef.current?.focus();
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

  const currentStep = !selectedLocation ? 1 : !selectedPlan ? 2 : 3;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Page Hero */}
      <div className="mb-8 border-b border-zinc-800 pb-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
          <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Abuja Metro Fiber &amp; Fixed Wireless Network</span>
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">
          Subscribe to Nexusgrid NFiber
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400 sm:text-base">
          Dedicated FTTH and enterprise-grade access engineered for estates across Abuja.
          Check coverage in your estate, choose a speed profile, and schedule installation in minutes.
        </p>

        {/* Accessible Step Progress Indicator */}
        <nav aria-label="Subscription checkout steps" className="mt-6">
          <ol className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
            {[
              { step: 1, label: "Check Estate Availability", done: Boolean(selectedLocation) },
              { step: 2, label: "Select NFiber Plan", done: Boolean(selectedPlan) },
              { step: 3, label: "Account & Installation", done: false },
            ].map((item) => {
              const isActive = currentStep === item.step;
              return (
                <li
                  key={item.step}
                  aria-current={isActive ? "step" : undefined}
                  className={`flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-xs font-medium transition-colors ${
                    item.done
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      : isActive
                      ? "border-zinc-700 bg-zinc-900 text-zinc-50"
                      : "border-zinc-800/80 bg-zinc-900/40 text-zinc-400"
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] ${
                      item.done
                        ? "bg-emerald-500 text-zinc-950"
                        : isActive
                        ? "border border-zinc-500 bg-zinc-800 text-zinc-50"
                        : "border border-zinc-700 text-zinc-400"
                    }`}
                  >
                    {item.done ? <Check className="h-3 w-3" aria-hidden="true" /> : item.step}
                  </span>
                  <span className="truncate">{item.label}</span>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>

      {/* Catalog Error Banner */}
      {catalogError ? (
        <div
          role="alert"
          className="mb-8 flex flex-col items-start justify-between gap-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-rose-300">
                Could not load live NFiber catalog
              </p>
              <p className="mt-0.5 text-xs text-rose-200/80">{catalogError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadCatalog()}
            className="inline-flex items-center gap-2 rounded-lg border border-rose-500/30 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-50 transition-colors hover:bg-zinc-800"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left 8 Columns: 3-Step Flow */}
        <div className="space-y-8 lg:col-span-8">
          {/* STEP 1: Check Estate Availability */}
          <section
            ref={step1Ref}
            aria-labelledby="step-1-heading"
            className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-md border border-zinc-700 bg-zinc-800 font-mono text-xs font-semibold text-zinc-200">
                  1
                </span>
                <div>
                  <h2 id="step-1-heading" className="text-base font-semibold text-zinc-50">
                    Check Estate Availability
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Select an active estate or district to confirm fiber readiness.
                  </p>
                </div>
              </div>
              {selectedLocation ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  {selectedLocation.name}
                </span>
              ) : null}
            </div>

            <div className="mt-4">
              {loadingCatalog ? (
                <div className="space-y-3">
                  <Skeleton className="h-11 w-full" />
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                  </div>
                </div>
              ) : locations.length === 0 ? (
                <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-8 text-center">
                  <Building2 className="mx-auto h-7 w-7 text-zinc-500" aria-hidden="true" />
                  <p className="mt-3 text-sm font-medium text-zinc-200">
                    No estates available yet
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">
                    Our network engineering team has not published active coverage zones yet. Please check back soon.
                  </p>
                </div>
              ) : (
                <>
                  <search className="mb-3">
                    <label htmlFor="estate-search" className="visually-hidden">
                      Search estates by name or city
                    </label>
                    <div className="relative">
                      <Search
                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
                        aria-hidden="true"
                      />
                      <input
                        id="estate-search"
                        type="search"
                        value={locationQuery}
                        onChange={(e) => setLocationQuery(e.target.value)}
                        spellCheck={false}
                        autoCorrect="off"
                        enterKeyHint="search"
                        placeholder="Search estate or district (e.g. Maitama, Guzape, Wuse, Gwarinpa)..."
                        className="min-h-[44px] w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-4 text-base text-zinc-50 placeholder:text-zinc-500 transition-colors focus:border-zinc-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 sm:text-sm"
                      />
                    </div>
                  </search>

                  {filteredLocations.length === 0 ? (
                    <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-6 text-center">
                      <p className="text-sm text-zinc-300">
                        No estates match &ldquo;{locationQuery}&rdquo;.
                      </p>
                      <button
                        type="button"
                        onClick={() => setLocationQuery("")}
                        className="mt-2 text-xs font-medium text-emerald-400 hover:text-emerald-300"
                      >
                        Clear search filter
                      </button>
                    </div>
                  ) : (
                    <div
                      role="radiogroup"
                      aria-labelledby="step-1-heading"
                      className="grid max-h-80 grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2"
                    >
                      {filteredLocations.map((loc) => {
                        const isSelectable = loc.status === "active";
                        const isSelected = selectedLocationId === loc.id && isSelectable;

                        return (
                          <button
                            key={loc.id}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            disabled={!isSelectable}
                            onClick={() => {
                              if (!isSelectable) return;
                              setSelectedLocationId(loc.id);
                              setSelectionError(null);
                            }}
                            className={`flex items-center justify-between gap-3 rounded-lg border p-3.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 ${
                              !isSelectable
                                ? "cursor-not-allowed border-zinc-800/70 bg-zinc-950/50 opacity-60"
                                : isSelected
                                ? "border-emerald-500 bg-zinc-950"
                                : "border-zinc-800 bg-zinc-950 hover:border-zinc-700 hover:bg-zinc-800/60"
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-zinc-50">
                                {loc.name}
                              </p>
                              <p className="mt-0.5 truncate text-xs text-zinc-400">
                                {loc.city}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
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
                              {isSelected ? (
                                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-zinc-950">
                                  <Check className="h-3 w-3" aria-hidden="true" />
                                </span>
                              ) : null}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          </section>

          {/* STEP 2: Select NFiber Plan */}
          <section
            ref={step2Ref}
            aria-labelledby="step-2-heading"
            className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-md border border-zinc-700 bg-zinc-800 font-mono text-xs font-semibold text-zinc-200">
                  2
                </span>
                <div>
                  <h2 id="step-2-heading" className="text-base font-semibold text-zinc-50">
                    Select NFiber Plan
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Unlimited data with unthrottled Abuja metro routing.
                  </p>
                </div>
              </div>
              {selectedPlan ? (
                <span className="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs font-medium text-emerald-400">
                  {selectedPlan.speed_profile}
                </span>
              ) : null}
            </div>

            <div className="mt-4">
              {loadingCatalog ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Skeleton className="h-36 w-full" />
                  <Skeleton className="h-36 w-full" />
                  <Skeleton className="h-36 w-full" />
                  <Skeleton className="h-36 w-full" />
                </div>
              ) : plans.length === 0 ? (
                <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-8 text-center">
                  <Wifi className="mx-auto h-7 w-7 text-zinc-500" aria-hidden="true" />
                  <p className="mt-3 text-sm font-medium text-zinc-200">
                    No subscription plans published
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">
                    Plans will appear here once configured by Nexusgrid billing operations.
                  </p>
                </div>
              ) : (
                <div
                  role="radiogroup"
                  aria-labelledby="step-2-heading"
                  className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                >
                  {plans.map((plan) => {
                    const isSelected = selectedPlanId === plan.id;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => {
                          setSelectedPlanId(plan.id);
                          setSelectionError(null);
                        }}
                        className={`group relative flex flex-col justify-between rounded-xl border p-4 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 ${
                          isSelected
                            ? "border-emerald-500 bg-zinc-950"
                            : "border-zinc-800 bg-zinc-950 hover:border-zinc-700 hover:bg-zinc-800/50"
                        }`}
                      >
                        <div className="flex w-full items-start justify-between gap-3">
                          <div>
                            <p className="text-base font-semibold text-zinc-50">
                              {plan.name}
                            </p>
                            <span className="mt-1.5 inline-block rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono text-xs text-emerald-400">
                              {plan.speed_profile}
                            </span>
                          </div>
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                              isSelected
                                ? "border-emerald-500 bg-emerald-500 text-zinc-950"
                                : "border-zinc-700 bg-zinc-900 text-transparent"
                            }`}
                            aria-hidden="true"
                          >
                            <Check className="h-3 w-3" />
                          </span>
                        </div>

                        <div className="mt-5 border-t border-zinc-800/80 pt-3">
                          <div className="flex items-baseline gap-1">
                            <span className="text-xl font-semibold tracking-tight text-zinc-50">
                              {formatNaira(plan.monthly_price_kobo)}
                            </span>
                            <span className="text-xs text-zinc-400">/ mo</span>
                          </div>
                          <p className="mt-1 text-xs text-zinc-400">
                            + {formatNaira(plan.install_fee_kobo)} install
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* STEP 3: Account & Installation Details */}
          <section
            aria-labelledby="step-3-heading"
            className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 sm:p-6"
          >
            <div className="flex items-center gap-2.5 border-b border-zinc-800 pb-4">
              <span className="flex h-6 w-6 items-center justify-center rounded-md border border-zinc-700 bg-zinc-800 font-mono text-xs font-semibold text-zinc-200">
                3
              </span>
              <div>
                <h2 id="step-3-heading" className="text-base font-semibold text-zinc-50">
                  Account &amp; Installation Details
                </h2>
                <p className="text-xs text-zinc-400">
                  Create your self-service credentials and specify your installation premises.
                </p>
              </div>
            </div>

            <form
              id="subscribe-form"
              method="post"
              noValidate
              onSubmit={(e) => void handleSubmit(e)}
              className="mt-5 space-y-5"
            >
              {/* Full Name */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="signup-full-name" className="text-sm font-medium text-zinc-200">
                  Full Name <span aria-hidden="true" className="text-rose-400">*</span>
                </label>
                <input
                  ref={fullNameRef}
                  id="signup-full-name"
                  name="full_name"
                  type="text"
                  required
                  autoComplete="name"
                  enterKeyHint="next"
                  value={fullName}
                  onBlur={() => handleBlur("fullName")}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    clearErrorOnInput("fullName", e.target.value);
                  }}
                  aria-invalid={fieldErrors.fullName ? "true" : "false"}
                  aria-describedby={fieldErrors.fullName ? "err-full-name" : undefined}
                  placeholder="Amina Ibrahim"
                  className={`ng-input min-h-[44px] w-full rounded-lg border ${
                    fieldErrors.fullName ? "border-rose-500" : "border-zinc-800"
                  } bg-zinc-950 px-3.5 py-2.5 text-base text-zinc-50 placeholder:text-zinc-500 transition-colors focus:border-zinc-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 sm:text-sm`}
                />
                {fieldErrors.fullName ? (
                  <p id="err-full-name" className="text-xs text-rose-400">
                    {fieldErrors.fullName}
                  </p>
                ) : null}
              </div>

              {/* Email & Phone Grid */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="signup-email" className="text-sm font-medium text-zinc-200">
                    Email Address <span aria-hidden="true" className="text-rose-400">*</span>
                  </label>
                  <span id="hint-email" className="text-xs text-zinc-400">
                    For payment receipts &amp; portal sign-in
                  </span>
                  <input
                    ref={emailRef}
                    id="signup-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    spellCheck={false}
                    enterKeyHint="next"
                    value={email}
                    onBlur={() => handleBlur("email")}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearErrorOnInput("email", e.target.value);
                    }}
                    aria-invalid={fieldErrors.email ? "true" : "false"}
                    aria-describedby={
                      fieldErrors.email ? "hint-email err-email" : "hint-email"
                    }
                    placeholder="amina@example.com"
                    className={`ng-input min-h-[44px] w-full rounded-lg border ${
                      fieldErrors.email ? "border-rose-500" : "border-zinc-800"
                    } bg-zinc-950 px-3.5 py-2.5 text-base text-zinc-50 placeholder:text-zinc-500 transition-colors focus:border-zinc-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 sm:text-sm`}
                  />
                  {fieldErrors.email ? (
                    <p id="err-email" className="text-xs text-rose-400">
                      {fieldErrors.email}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="signup-phone" className="text-sm font-medium text-zinc-200">
                    Phone Number <span aria-hidden="true" className="text-rose-400">*</span>
                  </label>
                  <span id="hint-phone" className="text-xs text-zinc-400">
                    Nigerian format, e.g. 0801 234 5678
                  </span>
                  <input
                    ref={phoneRef}
                    id="signup-phone"
                    name="phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    enterKeyHint="next"
                    value={phone}
                    onBlur={() => handleBlur("phone")}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      clearErrorOnInput("phone", e.target.value);
                    }}
                    aria-invalid={fieldErrors.phone ? "true" : "false"}
                    aria-describedby={
                      fieldErrors.phone ? "hint-phone err-phone" : "hint-phone"
                    }
                    placeholder="0801 234 5678"
                    className={`ng-input min-h-[44px] w-full rounded-lg border ${
                      fieldErrors.phone ? "border-rose-500" : "border-zinc-800"
                    } bg-zinc-950 px-3.5 py-2.5 text-base text-zinc-50 placeholder:text-zinc-500 transition-colors focus:border-zinc-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 sm:text-sm`}
                  />
                  {fieldErrors.phone ? (
                    <p id="err-phone" className="text-xs text-rose-400">
                      {fieldErrors.phone}
                    </p>
                  ) : null}
                </div>
              </div>

              {/* Portal Password */}
              <div ref={(node) => { passwordRef.current = node?.querySelector("input") ?? null; }}>
                <PasswordInput
                  id="signup-password"
                  name="password"
                  label="Portal Password"
                  hint="Used to log into your NFiber customer dashboard (minimum 8 characters)"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  enterKeyHint="next"
                  value={password}
                  onBlur={() => handleBlur("password")}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearErrorOnInput("password", e.target.value);
                  }}
                  errorMessage={fieldErrors.password}
                  placeholder="Minimum 8 characters"
                />
              </div>

              {/* Street / House / Flat Address */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="signup-address" className="text-sm font-medium text-zinc-200">
                  Street / House / Flat Address{" "}
                  <span aria-hidden="true" className="text-rose-400">*</span>
                </label>
                <span id="hint-address" className="text-xs text-zinc-400">
                  Include house number, street, block, or flat for our fiber splice crew
                </span>
                <input
                  ref={addressRef}
                  id="signup-address"
                  name="street_address"
                  type="text"
                  required
                  autoComplete="street-address"
                  enterKeyHint="done"
                  value={streetAddress}
                  onBlur={() => handleBlur("streetAddress")}
                  onChange={(e) => {
                    setStreetAddress(e.target.value);
                    clearErrorOnInput("streetAddress", e.target.value);
                  }}
                  aria-invalid={fieldErrors.streetAddress ? "true" : "false"}
                  aria-describedby={
                    fieldErrors.streetAddress
                      ? "hint-address err-address"
                      : "hint-address"
                  }
                  placeholder="House 12B, Danube Close, Flat 3"
                  className={`ng-input min-h-[44px] w-full rounded-lg border ${
                    fieldErrors.streetAddress ? "border-rose-500" : "border-zinc-800"
                  } bg-zinc-950 px-3.5 py-2.5 text-base text-zinc-50 placeholder:text-zinc-500 transition-colors focus:border-zinc-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 sm:text-sm`}
                />
                {fieldErrors.streetAddress ? (
                  <p id="err-address" className="text-xs text-rose-400">
                    {fieldErrors.streetAddress}
                  </p>
                ) : null}
              </div>
            </form>
          </section>
        </div>

        {/* Right 4 Columns: Sticky Order Summary */}
        <aside className="lg:sticky lg:top-24 lg:col-span-4">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 sm:p-6">
            <h2 className="text-base font-semibold text-zinc-50">Order Summary</h2>
            <p className="mt-1 text-xs text-zinc-400">
              First month subscription + fiber ONT installation.
            </p>

            <dl className="mt-5 space-y-3.5 border-t border-zinc-800 pt-4 text-sm">
              <div className="flex items-start justify-between gap-4">
                <dt className="text-zinc-400">Selected Estate</dt>
                <dd className="text-right font-medium text-zinc-100">
                  {selectedLocation ? (
                    <span>
                      {selectedLocation.name}
                      <span className="block text-xs font-normal text-zinc-400">
                        {selectedLocation.city}
                      </span>
                    </span>
                  ) : (
                    <span className="text-xs font-normal text-zinc-500">Not selected</span>
                  )}
                </dd>
              </div>

              <div className="flex items-start justify-between gap-4">
                <dt className="text-zinc-400">Selected Plan</dt>
                <dd className="text-right font-medium text-zinc-100">
                  {selectedPlan ? (
                    <span>
                      {selectedPlan.name}
                      <span className="mt-0.5 block font-mono text-xs font-normal text-emerald-400">
                        {selectedPlan.speed_profile}
                      </span>
                    </span>
                  ) : (
                    <span className="text-xs font-normal text-zinc-500">Not selected</span>
                  )}
                </dd>
              </div>

              <div className="border-t border-zinc-800/80 pt-3.5">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-zinc-400">Monthly Fee</dt>
                  <dd className="font-mono text-sm text-zinc-200">
                    {selectedPlan ? formatNaira(selectedPlan.monthly_price_kobo) : "—"}
                  </dd>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-4">
                  <dt className="text-zinc-400">Installation Fee</dt>
                  <dd className="font-mono text-sm text-zinc-200">
                    {selectedPlan ? formatNaira(selectedPlan.install_fee_kobo) : "—"}
                  </dd>
                </div>
              </div>

              <div className="flex items-baseline justify-between gap-4 border-t border-zinc-800 pt-4">
                <dt className="text-sm font-semibold text-zinc-50">Total Due Today</dt>
                <dd className="font-mono text-xl font-semibold tracking-tight text-emerald-400">
                  {totalDueKobo !== null ? formatNaira(totalDueKobo) : "₦0"}
                </dd>
              </div>
            </dl>

            {selectionError ? (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300"
              >
                {selectionError}
              </div>
            ) : null}

            <button
              type="submit"
              form="subscribe-form"
              disabled={submitting || loadingCatalog}
              className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-3 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Redirecting to Paystack...</span>
                </>
              ) : (
                <>
                  <span>
                    Proceed to Paystack Checkout
                    {totalDueKobo !== null ? ` (${formatNaira(totalDueKobo)})` : ""}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>

            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-zinc-400">
              <Lock className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
              <span>Secured by Paystack · Card, Bank Transfer &amp; USSD</span>
            </div>

            <div className="mt-4 rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-xs leading-relaxed text-zinc-400">
              <div className="flex items-center gap-1.5 font-medium text-zinc-300">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                <span>What happens next?</span>
              </div>
              <p className="mt-1">
                Once payment is confirmed, your NFiber account and PPPoE credentials are provisioned immediately and our Abuja field team schedules your ONT installation.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
