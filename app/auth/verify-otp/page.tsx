"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import apiClient from "@/services/api";
import ThemeToggle from "@/components/ThemeToggle";
import { setVerifiedPhoneInSession } from "@/lib/phoneVerificationGuard";
import {
  CurrencyCode,
  SUPPORTED_CURRENCIES,
  detectInitialCurrency,
} from "@/lib/currency";

function VerifyOtpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const purpose = (searchParams.get("purpose") || "signup").toLowerCase();
  const isResetFlow = purpose === "reset";

  const identifier =
    searchParams.get("identifier") ||
    searchParams.get("phone") ||
    searchParams.get("email") ||
    "";

  const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [resendTimer, setResendTimer] = useState(45);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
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
  }, [searchParams]);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const timer = window.setInterval(() => {
      setResendTimer((prev) => prev - 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendTimer]);

  const otpCode = otp.join("");

  const handleDigitChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...otp];
    next[index] = digit;
    setOtp(next);
    setErrorMessage("");

    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (!pasted) return;
    const next = ["", "", "", "", "", ""];
    pasted.split("").forEach((ch, idx) => {
      next[idx] = ch;
    });
    setOtp(next);
    setErrorMessage("");
    const focusIndex = Math.min(pasted.length, 5);
    inputRefs.current[focusIndex]?.focus();
  };

  const extractBackendError = (data: unknown, fallback: string): string => {
    if (!data || typeof data !== "object") return fallback;
    const record = data as Record<string, unknown>;
    const first = (val: unknown) =>
      Array.isArray(val) ? String(val[0]) : typeof val === "string" ? val : "";

    return (
      first(record.otp_code) ||
      first(record.phone_number) ||
      first(record.email) ||
      first(record.identifier) ||
      first(record.detail) ||
      first(record.error) ||
      first(record.non_field_errors) ||
      fallback
    );
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    setErrorMessage("");
    setSuccessMessage("");

    if (otpCode.length !== 6) {
      setErrorMessage("Please enter the complete 6-digit verification code.");
      return;
    }

    if (!identifier) {
      setErrorMessage(
        "Missing phone number or email. Please go back and try again."
      );
      return;
    }

    setIsLoading(true);
    try {
      if (isResetFlow) {
        await apiClient.post("/auth/verify-reset-otp/", {
          email: identifier,
          identifier,
          otp_code: otpCode,
        });

        window.localStorage.setItem("reset_identifier", identifier);
        window.localStorage.setItem("reset_otp_code", otpCode);
        setSuccessMessage("Reset code verified! Redirecting...");

        const qs = new URLSearchParams();
        qs.set("identifier", identifier);
        qs.set("otp", otpCode);
        qs.set("currency", currency);

        setTimeout(() => {
          router.push(`/auth/reset-password?${qs.toString()}`);
        }, 500);
        return;
      }

      await apiClient.post("/auth/verify-otp/", {
        phone_number: identifier,
        otp_code: otpCode,
      });

      setVerifiedPhoneInSession(identifier);
      setSuccessMessage("Phone number verified! Redirecting...");

      const qs = new URLSearchParams();
      qs.set("phone", identifier);
      qs.set("currency", currency);

      const roleParam = searchParams.get("role");
      const pickup = searchParams.get("pickup");
      const dropoff = searchParams.get("dropoff");
      const vehicle = searchParams.get("vehicle");
      if (roleParam) qs.set("role", roleParam);
      if (pickup) qs.set("pickup", pickup);
      if (dropoff) qs.set("dropoff", dropoff);
      if (vehicle) qs.set("vehicle", vehicle);

      setTimeout(() => {
        router.push(`/auth/role?${qs.toString()}`);
      }, 600);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        setErrorMessage(
          extractBackendError(
            error.response?.data,
            "Invalid or expired OTP code. Please try again."
          )
        );
      } else {
        setErrorMessage("Network error. Please check your connection.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendTimer > 0 || !identifier || isResending) return;
    setIsResending(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      if (isResetFlow) {
        await apiClient.post("/auth/request-password-reset-otp/", {
          email: identifier,
          identifier,
        });
      } else {
        await apiClient.post("/auth/send-otp/", {
          phone_number: identifier,
        });
      }
      setResendTimer(45);
      setSuccessMessage("A new 6-digit code has been sent.");
    } catch (error) {
      if (axios.isAxiosError(error)) {
        setErrorMessage(
          extractBackendError(
            error.response?.data,
            "Could not resend code right now. Please try again."
          )
        );
      } else {
        setErrorMessage("Could not resend code right now. Please try again.");
      }
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-dvh bg-surface text-ink transition-colors">
      <header className="sticky top-0 z-20 border-b border-edge bg-header backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link
            href={
              isResetFlow
                ? `/auth?mode=login&currency=${currency}`
                : `/auth?currency=${currency}`
            }
            className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-ink-secondary transition hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4 text-brand" />
            <span>Back</span>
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
            <ShieldCheck className="h-6 w-6" />
          </div>

          <h1 className="text-2xl font-black tracking-tight text-ink sm:text-3xl">
            {isResetFlow ? "Verify Reset Code" : "Verify your number"}
          </h1>
          <p className="mt-2 text-sm text-ink-secondary">
            Enter the 6-digit code sent to{" "}
            <strong className="font-bold text-ink">
              {identifier || "your account"}
            </strong>
          </p>

          {errorMessage && (
            <div className="mt-5 flex items-start gap-2 rounded-xl border border-status-danger/30 bg-status-danger/10 p-3 text-xs font-semibold text-status-danger">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="mt-5 flex items-start gap-2 rounded-xl border border-status-success/30 bg-status-success/10 p-3 text-xs font-semibold text-status-success">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          <form onSubmit={handleVerifyOtp} className="mt-6">
            <div className="grid grid-cols-6 gap-2 sm:gap-3">
              {otp.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    inputRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  onPaste={handlePaste}
                  aria-label={`OTP digit ${idx + 1}`}
                  className="h-12 w-full rounded-2xl border border-edge bg-subtle text-center text-lg font-black text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20 sm:h-14 sm:text-xl"
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={isLoading || otpCode.length < 6}
              className="mt-7 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand py-4 text-sm font-extrabold text-white shadow-lg shadow-brand/25 transition hover:bg-brand-hover disabled:opacity-60"
            >
              <span>
                {isLoading
                  ? "Verifying..."
                  : isResetFlow
                  ? "Continue to New Password"
                  : "Verify & Continue"}
              </span>
              {!isLoading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-center text-xs text-ink-secondary">
            {resendTimer > 0 ? (
              <span>
                Resend code in{" "}
                <strong className="font-bold text-ink">{resendTimer}s</strong>
              </span>
            ) : (
              <button
                type="button"
                onClick={handleResend}
                disabled={isResending}
                className="inline-flex items-center gap-1.5 font-bold text-brand hover:underline disabled:opacity-60"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{isResending ? "Sending..." : "Resend Code"}</span>
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-surface text-sm text-ink-muted">
          Loading verification...
        </div>
      }
    >
      <VerifyOtpContent />
    </Suspense>
  );
}
