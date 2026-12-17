"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Mail,
} from "lucide-react";
import apiClient from "@/services/api";
import ThemeToggle from "@/components/ThemeToggle";
import {
  CurrencyCode,
  SUPPORTED_CURRENCIES,
  detectInitialCurrency,
} from "@/lib/currency";

function ForgotPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [currency, setCurrency] = useState<CurrencyCode>("NGN");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  useEffect(() => {
    const queryCurrency = searchParams.get("currency") as CurrencyCode | null;
    if (queryCurrency && queryCurrency in SUPPORTED_CURRENCIES) {
      setCurrency(queryCurrency);
      window.localStorage.setItem("coda_currency", queryCurrency);
    } else {
      setCurrency(detectInitialCurrency());
    }

    const initialEmail =
      searchParams.get("email") ||
      searchParams.get("identifier") ||
      window.localStorage.getItem("saved_email") ||
      "";
    if (initialEmail.includes("@")) {
      setEmail(initialEmail.trim());
    }
  }, [searchParams]);

  const handleSendResetEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setInfoMessage("");

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    setIsLoading(true);
    try {
      await apiClient.post("/auth/request-password-reset-otp/", {
        email: cleanEmail,
        identifier: cleanEmail,
      });

      window.localStorage.setItem("reset_identifier", cleanEmail);
      window.localStorage.setItem("saved_email", cleanEmail);
      setInfoMessage(
        `We sent a reset code to ${cleanEmail}. Redirecting to verification...`
      );

      const qs = new URLSearchParams();
      qs.set("purpose", "reset");
      qs.set("identifier", cleanEmail);
      qs.set("currency", currency);

      setTimeout(() => {
        router.push(`/auth/verify-otp?${qs.toString()}`);
      }, 700);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const data = error.response?.data as
          | Record<string, unknown>
          | undefined;
        const firstField = (val: unknown) =>
          Array.isArray(val) ? String(val[0]) : typeof val === "string" ? val : "";

        const msg =
          firstField(data?.email) ||
          firstField(data?.identifier) ||
          firstField(data?.detail) ||
          firstField(data?.error) ||
          "Could not send reset code to that email. Please check and try again.";
        setErrorMessage(msg);
      } else {
        setErrorMessage("Network error. Please check your server connection.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-surface text-ink transition-colors">
      <header className="sticky top-0 z-20 border-b border-edge bg-header backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link
            href={`/auth?mode=login&currency=${currency}`}
            className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-ink-secondary transition hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4 text-brand" />
            <span>Back to Login</span>
          </Link>

          <Link href="/" className="text-lg font-black tracking-tight text-ink">
            Coda<span className="text-brand">Express</span>
          </Link>

          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex max-w-md flex-col justify-center px-4 py-10 sm:py-14">
        <div className="rounded-3xl border border-edge bg-card p-6 shadow-xl shadow-slate-950/5 dark:shadow-black/50 sm:p-8">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-light text-brand">
            <Mail className="h-6 w-6" />
          </div>

          <h1 className="text-2xl font-black tracking-tight text-ink sm:text-3xl">
            Forgot your password?
          </h1>
          <p className="mt-2 text-sm text-ink-secondary">
            Enter your account email and we&apos;ll send you a verification code
            to reset your password.
          </p>

          {errorMessage && (
            <div className="mt-5 flex items-start gap-2 rounded-xl border border-status-danger/30 bg-status-danger/10 p-3 text-xs font-semibold text-status-danger">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {infoMessage && (
            <div className="mt-5 flex items-start gap-2 rounded-xl border border-status-success/30 bg-status-success/10 p-3 text-xs font-semibold text-status-success">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{infoMessage}</span>
            </div>
          )}

          <form onSubmit={handleSendResetEmail} noValidate className="mt-6">
            <label className="mb-1.5 block text-xs font-semibold text-ink-secondary">
              Email Address *
            </label>
            <div className="flex items-center gap-2.5 rounded-2xl border border-edge bg-subtle px-3.5 py-3.5 focus-within:border-brand">
              <Mail className="h-4 w-4 shrink-0 text-ink-muted" />
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErrorMessage("");
                }}
                placeholder="you@example.com"
                className="w-full bg-transparent text-base font-medium text-ink placeholder:text-ink-muted outline-none sm:text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand py-4 text-sm font-extrabold text-white shadow-lg shadow-brand/25 transition hover:bg-brand-hover disabled:opacity-60"
            >
              <span>{isLoading ? "Sending Email..." : "Send Reset Code"}</span>
              {!isLoading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-surface text-sm text-ink-muted">
          Loading...
        </div>
      }
    >
      <ForgotPasswordContent />
    </Suspense>
  );
}
