"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Loader2, Shield } from "lucide-react";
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
      toast.success("NOC session active", `Signed in as ${me.full_name} (${me.role}).`);
      onAuthenticated(me);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Invalid admin credentials.";
      setErrorMsg(msg);
      toast.error("NOC authentication failed", msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-900 p-6 sm:p-8">
        <div className="mb-6">
          <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-emerald-400">
            <Shield className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="mt-4 flex items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-zinc-50">
              Nexusgrid NOC
            </h1>
            <span className="rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 font-mono text-[11px] text-zinc-300">
              ADMIN
            </span>
          </div>
          <p className="mt-1 text-sm text-zinc-400">
            Sign in with your operations credentials to manage subscribers, estates, and MikroTik routers.
          </p>
        </div>

        {errorMsg ? (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        ) : null}

        <form method="post" onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="admin-email" className="text-sm font-medium text-zinc-200">
              Staff Email <span aria-hidden="true" className="text-rose-400">*</span>
            </label>
            <input
              id="admin-email"
              name="email"
              type="email"
              required
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="noc@nexusgrid.com.ng"
              className="ng-input min-h-[44px] w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-base text-zinc-50 placeholder:text-zinc-500 transition-colors focus:border-zinc-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 sm:text-sm"
            />
          </div>

          <PasswordInput
            id="admin-password"
            name="password"
            label="Password"
            required
            autoComplete="current-password"
            enterKeyHint="done"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter NOC password"
          />

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Authenticating...</span>
              </>
            ) : (
              <span>Sign In to NOC</span>
            )}
          </button>
        </form>

        <div className="mt-6 border-t border-zinc-800 pt-5 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Nexusgrid NFiber checkout</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
