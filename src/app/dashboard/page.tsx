"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Clock,
  CreditCard,
  Loader2,
  LogOut,
  MapPin,
  Phone,
  RefreshCw,
  Router,
  Wifi,
} from "lucide-react";
import {
  CUSTOMER_UNAUTH_EVENT,
  clearCustomerToken,
  customerApi,
  getCustomerToken,
} from "@/lib/api";
import { formatDate, formatNaira } from "@/lib/format";
import type { CustomerProfile } from "@/types/api";
import { PublicNavbar } from "@/components/PublicNavbar";
import { CopyButton } from "@/components/ui/CopyButton";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SwitchControl } from "@/components/ui/SwitchControl";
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
          err instanceof Error ? err.message : "Failed to load your account details."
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
    return () => window.removeEventListener(CUSTOMER_UNAUTH_EVENT, onUnauthorized);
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
        err instanceof Error ? err.message : "Could not update Auto-Pay preference.";
      toast.error("Auto-Pay update failed", msg);
    } finally {
      setUpdatingAutoPay(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50">
      <PublicNavbar />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        {initializing ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading customer dashboard">
            <div className="flex flex-col justify-between gap-4 border-b border-zinc-800 pb-6 sm:flex-row sm:items-center">
              <div className="space-y-2">
                <Skeleton className="h-7 w-56" />
                <Skeleton className="h-4 w-40" />
              </div>
              <div className="flex items-center gap-2">
                <Skeleton className="h-7 w-24 rounded-full" />
                <Skeleton className="h-7 w-28 rounded-full" />
                <Skeleton className="h-9 w-24 rounded-lg" />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Skeleton className="h-72 w-full rounded-xl" />
              <Skeleton className="h-72 w-full rounded-xl" />
            </div>
          </div>
        ) : loadError && !profile ? (
          <div className="mx-auto max-w-md rounded-xl border border-zinc-800 bg-zinc-900 p-6 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-rose-400" aria-hidden="true" />
            <h1 className="mt-3 text-base font-semibold text-zinc-50">
              Unable to load dashboard
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{loadError}</p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => void fetchProfile(false)}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
              >
                Sign out
              </button>
            </div>
          </div>
        ) : !profile ? (
          /* Unauthenticated State: Minimalist Customer Login Card */
          <div className="mx-auto max-w-md py-6 sm:py-10">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6 sm:p-8">
              <div className="mb-6">
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-emerald-400">
                  <Wifi className="h-4 w-4" aria-hidden="true" />
                </div>
                <h1 className="mt-4 text-xl font-semibold tracking-tight text-zinc-50">
                  Customer Portal
                </h1>
                <p className="mt-1 text-sm text-zinc-400">
                  Sign in to view your NFiber connection, PPPoE credentials, and billing settings.
                </p>
              </div>

              {loginError ? (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                  <span>{loginError}</span>
                </div>
              ) : null}

              <form method="post" onSubmit={(e) => void handleLogin(e)} className="space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="customer-email" className="text-sm font-medium text-zinc-200">
                    Email Address <span aria-hidden="true" className="text-rose-400">*</span>
                  </label>
                  <input
                    id="customer-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="username"
                    spellCheck={false}
                    enterKeyHint="next"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="ng-input min-h-[44px] w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-base text-zinc-50 placeholder:text-zinc-500 transition-colors focus:border-zinc-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 sm:text-sm"
                  />
                </div>

                <PasswordInput
                  id="customer-password"
                  name="password"
                  label="Password"
                  required
                  autoComplete="current-password"
                  enterKeyHint="done"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your portal password"
                />

                <button
                  type="submit"
                  disabled={loggingIn}
                  className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loggingIn ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <span>Sign In</span>
                  )}
                </button>
              </form>

              <div className="mt-6 border-t border-zinc-800 pt-5 text-center">
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition-colors hover:text-emerald-400"
                >
                  <span>New to NFiber? Order Fiber</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        ) : (
          /* Authenticated State: Self-Service Bento Dashboard */
          <div className="space-y-6">
            {/* Top Header */}
            <div className="flex flex-col justify-between gap-4 border-b border-zinc-800 pb-6 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
                  {profile.full_name}
                </h1>
                <p className="mt-0.5 text-sm text-zinc-400">{profile.email}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-zinc-500">Account:</span>
                  <StatusBadge status={profile.status} />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-zinc-500">Install:</span>
                  <StatusBadge status={profile.install_status} />
                </div>

                <button
                  type="button"
                  disabled={refreshing}
                  onClick={() => void fetchProfile(true)}
                  aria-label="Refresh account status"
                  title="Refresh account status"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-zinc-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Logout</span>
                </button>
              </div>
            </div>

            {/* Contextual Alert Banners */}
            {profile.status === "suspended" ? (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-rose-300">
                    Service Paused — Billing Renewal Required
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-rose-200/90">
                    Your NFiber PPPoE session is currently suspended due to an overdue billing cycle.
                    Enable Auto-Pay with an active card or contact Nexusgrid Billing Support to restore high-speed access immediately.
                  </p>
                </div>
              </div>
            ) : null}

            {profile.install_status === "pending_install" ? (
              <div
                role="status"
                className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200"
              >
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-amber-300">
                    Fiber Installation Pending Scheduling
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-amber-200/90">
                    Your subscription order and payment have been logged. Our Abuja field engineering
                    team will call <span className="font-medium text-amber-100">{profile.phone}</span> to schedule your drop cable and ONT installation.
                  </p>
                </div>
              </div>
            ) : null}

            {/* 2-Column Bento Grid */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Card 1: Plan & Billing */}
              <section
                aria-labelledby="plan-billing-heading"
                className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900 p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-4 border-b border-zinc-800 pb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-300">
                        <CreditCard className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <h2 id="plan-billing-heading" className="text-base font-semibold text-zinc-50">
                        Plan &amp; Billing
                      </h2>
                    </div>
                    {profile.speed_profile ? (
                      <span className="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 font-mono text-xs font-medium text-emerald-400">
                        {profile.speed_profile}
                      </span>
                    ) : null}
                  </div>

                  <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-4">
                      <dt className="text-xs text-zinc-400">Subscribed Plan</dt>
                      <dd className="mt-1 text-base font-semibold text-zinc-50">
                        {profile.plan_name ?? "—"}
                      </dd>
                    </div>

                    <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-4">
                      <dt className="text-xs text-zinc-400">Monthly Rate</dt>
                      <dd className="mt-1 font-mono text-base font-semibold text-zinc-50">
                        {profile.monthly_price_kobo !== null &&
                        profile.monthly_price_kobo !== undefined
                          ? `${formatNaira(profile.monthly_price_kobo)} / mo`
                          : "—"}
                      </dd>
                    </div>

                    <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-4 sm:col-span-2">
                      <div className="flex items-center justify-between gap-2">
                        <dt className="flex items-center gap-1.5 text-xs text-zinc-400">
                          <Calendar className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
                          <span>Next Billing Date</span>
                        </dt>
                        <dd className="font-mono text-sm font-medium text-zinc-100">
                          {formatDate(profile.next_billing_date)}
                        </dd>
                      </div>
                    </div>
                  </dl>
                </div>

                {/* Interactive Auto-Pay Switch */}
                <div className="mt-6 flex items-center justify-between gap-4 rounded-lg border border-zinc-800 bg-zinc-950 p-4">
                  <div className="min-w-0">
                    <label
                      htmlFor="customer-autopay-switch"
                      className="cursor-pointer text-sm font-medium text-zinc-100"
                    >
                      Automatic Renewal (Auto-Pay)
                    </label>
                    <p id="autopay-desc" className="mt-0.5 text-xs text-zinc-400">
                      Automatically renew your monthly subscription via Paystack authorization.
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {updatingAutoPay ? (
                      <Loader2 className="h-4 w-4 animate-spin text-zinc-400" aria-hidden="true" />
                    ) : null}
                    <SwitchControl
                      id="customer-autopay-switch"
                      checked={profile.auto_pay_enabled}
                      disabled={updatingAutoPay}
                      ariaDescribedBy="autopay-desc"
                      onChange={(checked) => void handleToggleAutoPay(checked)}
                    />
                  </div>
                </div>
              </section>

              {/* Card 2: Connection & Premises */}
              <section
                aria-labelledby="connection-premises-heading"
                className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900 p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-4 border-b border-zinc-800 pb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-300">
                        <Router className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <h2
                        id="connection-premises-heading"
                        className="text-base font-semibold text-zinc-50"
                      >
                        Connection &amp; Premises
                      </h2>
                    </div>
                  </div>

                  <dl className="mt-5 space-y-3.5 text-sm">
                    <div className="flex items-start justify-between gap-4 rounded-lg border border-zinc-800 bg-zinc-950 p-3.5">
                      <dt className="flex items-center gap-2 text-xs text-zinc-400">
                        <MapPin className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
                        <span>Estate / Location</span>
                      </dt>
                      <dd className="text-right font-medium text-zinc-100">
                        {profile.location_name ?? "—"}
                      </dd>
                    </div>

                    <div className="flex items-start justify-between gap-4 rounded-lg border border-zinc-800 bg-zinc-950 p-3.5">
                      <dt className="text-xs text-zinc-400">Street Address</dt>
                      <dd className="max-w-xs text-right text-sm text-zinc-200">
                        {profile.street_address ?? "—"}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between gap-4 rounded-lg border border-zinc-800 bg-zinc-950 p-3.5">
                      <dt className="flex items-center gap-2 text-xs text-zinc-400">
                        <Phone className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
                        <span>Phone Number</span>
                      </dt>
                      <dd className="font-mono text-sm text-zinc-200">
                        {profile.phone || "—"}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* PPPoE Username Block with One-Click Copy */}
                <div className="mt-6 rounded-lg border border-zinc-800 bg-zinc-950 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-zinc-400">PPPoE Username</p>
                      <p className="mt-1 break-all font-mono text-sm font-semibold text-emerald-400">
                        {profile.pppoe_username}
                      </p>
                    </div>
                    <CopyButton
                      value={profile.pppoe_username}
                      label="Copy"
                      onCopied={() =>
                        toast.success(
                          "PPPoE username copied",
                          `${profile.pppoe_username} copied to clipboard.`
                        )
                      }
                    />
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
