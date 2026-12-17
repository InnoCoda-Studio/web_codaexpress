"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
} from "lucide-react";
import apiClient from "@/services/api";
import ThemeToggle from "@/components/ThemeToggle";
import {
  CurrencyCode,
  SUPPORTED_CURRENCIES,
  detectInitialCurrency,
} from "@/lib/currency";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [identifier, setIdentifier] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [currency, setCurrency] = useState<CurrencyCode>("NGN");

  useEffect(() => {
    const queryCurrency = searchParams.get("currency") as CurrencyCode | null;
    if (queryCurrency && queryCurrency in SUPPORTED_CURRENCIES) {
      setCurrency(queryCurrency);
      window.localStorage.setItem("coda_currency", queryCurrency);
    } else {
      setCurrency(detectInitialCurrency());
    }

    const qIdentifier =
      searchParams.get("identifier") ||
      searchParams.get("phone") ||
      searchParams.get("email") ||
      "";
    const qOtp = searchParams.get("otp") || searchParams.get("otp_code") || "";

    const savedIdentifier =
      window.localStorage.getItem("reset_identifier") ||
      window.localStorage.getItem("saved_email") ||
      "";
    const savedOtp = window.localStorage.getItem("reset_otp_code") || "";

    setIdentifier((qIdentifier || savedIdentifier).trim());
    setOtpCode((qOtp || savedOtp).trim());
  }, [searchParams]);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const cleanIdentifier = identifier.trim();
    const cleanOtp = otpCode.trim();

    if (!cleanIdentifier) {
      setErrorMessage("Account phone number or email is missing.");
      return;
    }

    if (!cleanOtp) {
      setErrorMessage("OTP verification code is required.");
      return;
    }

    if (!newPassword || newPassword.length < 6) {
      setErrorMessage("Password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage("Passwords do not match. Please re-check.");
      return;
    }

    try {
      setIsLoading(true);

      const payload = {
        identifier: cleanIdentifier,
        otp_code: cleanOtp,
        new_password: newPassword,
      };

      const response = await apiClient.post("/auth/request-password-reset-otp/", payload);

      if (response.status === 200 || response.status === 201) {
        try {
          window.localStorage.removeItem("reset_otp_code");
          if (cleanIdentifier.includes("@")) {
            window.localStorage.setItem("saved_email", cleanIdentifier);
          }
        } catch {
          // Ignore storage errors
        }

        setSuccessMessage(
          "Your password has been updated successfully. Redirecting to login..."
        );

        const loginUrl = `/auth?mode=login&identifier=${encodeURIComponent(
          cleanIdentifier
        )}&currency=${currency}`;
        setTimeout(() => {
          router.push(loginUrl);
        }, 1200);
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const data = error.response?.data as
          | Record<string, unknown>
          | undefined;
        const firstField = (val: unknown) =>
          Array.isArray(val) ? String(val[0]) : typeof val === "string" ? val : "";

        const serverError =
          firstField(data?.new_password) ||
          firstField(data?.otp_code) ||
          firstField(data?.identifier) ||
          firstField(data?.non_field_errors) ||
          firstField(data?.detail) ||
          firstField(data?.error) ||
          "Failed to reset password. Please request a new code and try again.";

        setErrorMessage(serverError);
      } else {
        setErrorMessage(
          "Failed to reset password. Please request a new code and try again."
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  const loginHref = `/auth?mode=login&currency=${currency}`;
  const backHref = `/auth/verify-otp?purpose=reset&identifier=${encodeURIComponent(
    identifier
  )}&currency=${currency}`;

  return (
    <div className="min-h-dvh bg-surface text-ink transition-colors">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-edge bg-header backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link
            href={backHref}
            className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-ink-secondary transition hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4 text-brand" />
            <span>Back</span>
          </Link>

          <Link href="/" className="inline-flex items-center gap-1.5">
            <span className="text-lg font-black tracking-tight text-ink">
              Coda<span className="text-brand">Express</span>
            </span>
          </Link>

          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex max-w-md flex-col justify-between px-4 py-8 sm:py-12">
        <div className="rounded-3xl border border-edge bg-card p-6 shadow-xl shadow-slate-950/5 dark:shadow-black/40 sm:p-8">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-light text-brand">
            <Lock className="h-7 w-7" />
          </div>

          <h1 className="text-2xl font-black tracking-tight text-ink sm:text-3xl">
            Set New Password
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary sm:text-base">
            Create a strong password for your CodaExpress account.
          </p>

          {identifier && (
            <p className="mt-2 text-xs font-semibold text-ink-muted">
              Account: <span className="text-ink">{identifier}</span>
            </p>
          )}

          {/* Error Banner */}
          {errorMessage && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-status-danger/30 bg-status-danger/10 p-3.5 text-sm font-medium text-status-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Success Banner */}
          {successMessage && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-status-success/30 bg-status-success/10 p-3.5 text-sm font-medium text-status-success">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          <form onSubmit={handleResetPassword} noValidate className="mt-6 space-y-4">
            {/* Fallback OTP Code Field if opened without query/localStorage OTP */}
            {!searchParams.get("otp") && !searchParams.get("otp_code") && (
              <div className="rounded-2xl border border-edge bg-subtle px-4 py-3 focus-within:border-brand">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  OTP Code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={otpCode}
                  onChange={(e) => {
                    setOtpCode(e.target.value);
                    if (errorMessage) setErrorMessage("");
                  }}
                  placeholder="Enter verification code"
                  className="mt-1 w-full bg-transparent text-base font-medium text-ink placeholder:text-ink-muted outline-none sm:text-sm"
                />
              </div>
            )}

            {/* New Password */}
            <div className="rounded-2xl border border-edge bg-subtle px-4 py-3 focus-within:border-brand">
              <div className="flex items-center justify-between gap-2">
                <div className="flex-1">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    New Password
                  </label>
                  <input
                    type={showNewPassword ? "text" : "password"}
                    autoCapitalize="none"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (errorMessage) setErrorMessage("");
                    }}
                    placeholder="At least 6 characters"
                    className="mt-1 w-full bg-transparent text-base text-ink placeholder:text-ink-muted outline-none sm:text-sm"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-label={
                    showNewPassword ? "Hide new password" : "Show new password"
                  }
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-secondary transition hover:bg-card hover:text-ink"
                >
                  {showNewPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="rounded-2xl border border-edge bg-subtle px-4 py-3 focus-within:border-brand">
              <div className="flex items-center justify-between gap-2">
                <div className="flex-1">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    Confirm Password
                  </label>
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    autoCapitalize="none"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (errorMessage) setErrorMessage("");
                    }}
                    placeholder="Re-enter new password"
                    className="mt-1 w-full bg-transparent text-base text-ink placeholder:text-ink-muted outline-none sm:text-sm"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-secondary transition hover:bg-card hover:text-ink"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="mt-2 flex min-h-[48px] w-full items-center justify-center rounded-xl bg-brand py-4 text-base font-bold text-white shadow-md shadow-brand/25 transition hover:bg-brand-hover disabled:opacity-60"
            >
              {isLoading ? "Updating Password..." : "Update Password"}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link
              href={loginHref}
              className="text-sm text-ink-secondary transition hover:text-ink"
            >
              Cancel &amp; Return to{" "}
              <span className="font-bold text-brand">Log In</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-surface text-sm text-ink-muted">
          Loading password reset...
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
