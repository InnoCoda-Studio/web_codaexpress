"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import axios from "axios";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
} from "lucide-react";
import apiClient from "@/services/api";
import ThemeToggle from "@/components/ThemeToggle";
import CountryCallingPicker, {
  COUNTRY_CALLING_LIST,
} from "@/components/CountryCallingPicker";
import {
  CurrencyCode,
  SUPPORTED_CURRENCIES,
  detectInitialCurrency,
} from "@/lib/currency";

type AuthMode = "phone" | "login";

function AuthPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialMode: AuthMode =
    searchParams.get("mode") === "login" ? "login" : "phone";
  const roleParam = (searchParams.get("role") || "").toUpperCase();
  const preferredRole: "CUSTOMER" | "RIDER" | "" =
    roleParam === "RIDER" ? "RIDER" : roleParam === "CUSTOMER" ? "CUSTOMER" : "";

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [currency, setCurrency] = useState<CurrencyCode>("NGN");

  // Phone entry state (required step before any new account signup)
  const [selectedIso, setSelectedIso] = useState("NG");
  const [rawPhone, setRawPhone] = useState("");

  // Email/Password login state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Shared UI states
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const activeCountry =
    COUNTRY_CALLING_LIST.find((c) => c.iso === selectedIso) ||
    COUNTRY_CALLING_LIST[0];

  useEffect(() => {
    setMode(searchParams.get("mode") === "login" ? "login" : "phone");

    const queryCurrency = searchParams.get("currency") as CurrencyCode | null;
    if (queryCurrency && queryCurrency in SUPPORTED_CURRENCIES) {
      setCurrency(queryCurrency);
      window.localStorage.setItem("coda_currency", queryCurrency);
    } else {
      setCurrency(detectInitialCurrency());
    }

    const queryEmail = searchParams.get("email");
    const savedEmail = window.localStorage.getItem("saved_email");
    if (queryEmail) {
      setEmail(queryEmail);
    } else if (savedEmail) {
      setEmail(savedEmail);
    }
  }, [searchParams]);

  const buildNextDestination = (role?: string, userData?: Record<string, unknown>) => {
    const resolvedRole = (role || preferredRole || "CUSTOMER").toUpperCase();

    const nextParam = searchParams.get("next");
    if (nextParam && nextParam.startsWith("/")) {
      return nextParam;
    }

    const qs = new URLSearchParams();
    if (resolvedRole === "RIDER") qs.set("role", "rider");

    const pickup = searchParams.get("pickup");
    const dropoff = searchParams.get("dropoff");
    const vehicle = searchParams.get("vehicle");
    if (pickup) qs.set("pickup", pickup);
    if (dropoff) qs.set("dropoff", dropoff);
    if (vehicle) qs.set("vehicle", vehicle);
    qs.set("currency", currency);

    const queryString = qs.toString();

    if (resolvedRole === "RIDER") {
      const onboardingCompleted = Boolean(
        userData?.rider_profile &&
          typeof userData.rider_profile === "object" &&
          (userData.rider_profile as { onboarding_completed?: boolean })
            .onboarding_completed
      );

      if (!onboardingCompleted) {
        return `/auth/signup/rider/onboarding${queryString ? `?${queryString}` : ""}`;
      }
      return `/rider/dashboard${queryString ? `?${queryString}` : ""}`;
    }

    return `/dashboard${queryString ? `?${queryString}` : ""}`;
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!rawPhone || rawPhone.trim().length < 7) {
      setErrorMessage("Please enter a valid phone number to verify.");
      return;
    }

    const cleanNumber = rawPhone.trim().replace(/^0+/, "");
    const formattedPhone = `+${activeCountry.callingCode}${cleanNumber}`;

    setIsLoading(true);
    try {
      await apiClient.post("/auth/send-otp/", {
        phone_number: formattedPhone,
      });

      window.sessionStorage.removeItem("coda_verified_phone");

      const qs = new URLSearchParams();
      qs.set("phone", formattedPhone);
      if (preferredRole) qs.set("role", preferredRole.toLowerCase());
      qs.set("currency", currency);

      const pickup = searchParams.get("pickup");
      const dropoff = searchParams.get("dropoff");
      const vehicle = searchParams.get("vehicle");
      if (pickup) qs.set("pickup", pickup);
      if (dropoff) qs.set("dropoff", dropoff);
      if (vehicle) qs.set("vehicle", vehicle);

      router.push(`/auth/verify-otp?${qs.toString()}`);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const data = error.response?.data;
        const msg =
          data?.phone_number?.[0] ||
          data?.detail ||
          data?.error ||
          "Unable to send OTP. Please try again.";
        setErrorMessage(String(msg));
      } else {
        setErrorMessage("Network error. Please check your connection.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setErrorMessage("Please enter both email and password.");
      return;
    }

    setIsLoading(true);
    try {
      const response = await apiClient.post("/auth/login/", {
        email: normalizedEmail,
        password,
      });

      if (response.data?.access && response.data?.refresh) {
        const userRole = String(
          response.data.user?.role || preferredRole || "CUSTOMER"
        ).toUpperCase();

        window.localStorage.setItem("access_token", response.data.access);
        window.localStorage.setItem("refresh_token", response.data.refresh);
        window.localStorage.setItem("user_role", userRole);

        if (rememberMe) {
          window.localStorage.setItem("saved_email", normalizedEmail);
        } else {
          window.localStorage.removeItem("saved_email");
        }

        router.push(buildNextDestination(userRole, response.data.user));
      } else {
        setErrorMessage("Invalid response from server. Please try again.");
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const data = error.response?.data;
        if (data?.detail) {
          setErrorMessage(String(data.detail));
        } else if (data?.non_field_errors?.[0]) {
          setErrorMessage(String(data.non_field_errors[0]));
        } else {
          setErrorMessage("Invalid credentials. Please check and try again.");
        }
      } else {
        setErrorMessage("Network error. Please check your server connection.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const switchToPhoneSignup = () => {
    setErrorMessage("");
    setMode("phone");
  };

  return (
    <div className="min-h-dvh bg-surface text-ink transition-colors">
      {/* Top Header */}
      <header className="sticky top-0 z-20 border-b border-edge bg-header backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-ink-secondary transition hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4 text-brand" />
            <span>Home</span>
          </Link>

          <Link href="/" className="inline-flex items-center gap-1.5">
            <span className="text-lg font-black tracking-tight text-ink">
              Coda<span className="text-brand">Express</span>
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-full border border-edge bg-card px-2.5 py-1 text-xs font-semibold">
              <Globe className="mr-1.5 h-3.5 w-3.5 text-brand" />
              <select
                aria-label="Currency"
                value={currency}
                onChange={(e) => {
                  const next = e.target.value as CurrencyCode;
                  setCurrency(next);
                  window.localStorage.setItem("coda_currency", next);
                }}
                className="bg-transparent font-bold text-ink outline-none"
              >
                {Object.values(SUPPORTED_CURRENCIES).map((c) => (
                  <option key={c.code} value={c.code} className="bg-card text-ink">
                    {c.code}
                  </option>
                ))}
              </select>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Card */}
      <main className="mx-auto flex max-w-md flex-col justify-center px-4 py-10 sm:py-14">
        <div className="rounded-3xl border border-edge bg-card p-6 shadow-xl shadow-slate-950/5 dark:shadow-black/50 sm:p-8">
          {preferredRole && (
            <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand-light px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand">
              {preferredRole === "RIDER"
                ? "Rider & Fleet Mode"
                : "Customer Dispatch Mode"}
            </div>
          )}

          {/* Mode Switcher Tabs */}
          <div className="mb-6 grid grid-cols-2 rounded-2xl border border-edge bg-subtle p-1 text-xs font-bold">
            <button
              type="button"
              onClick={switchToPhoneSignup}
              className={`rounded-xl py-2.5 transition ${
                mode === "phone"
                  ? "bg-brand text-white shadow-md shadow-brand/25"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              Sign Up (Verify Phone)
            </button>
            <button
              type="button"
              onClick={() => {
                setErrorMessage("");
                setMode("login");
              }}
              className={`rounded-xl py-2.5 transition ${
                mode === "login"
                  ? "bg-brand text-white shadow-md shadow-brand/25"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              Log In
            </button>
          </div>

          {/* PHONE NUMBER ENTRY -> MANDATORY OTP VERIFICATION BEFORE SIGNUP */}
          {mode === "phone" && (
            <form onSubmit={handleSendOtp}>
              <h1 className="text-2xl font-black tracking-tight text-ink sm:text-3xl">
                Verify your phone number
              </h1>
              <p className="mt-2 text-sm text-ink-secondary">
                Every new CodaExpress account requires a 6-digit OTP code sent
                to your phone before signup.
              </p>

              <div className="mt-6 flex items-center rounded-2xl border border-edge bg-subtle focus-within:border-brand">
                <CountryCallingPicker
                  selectedIso={selectedIso}
                  disabled={isLoading}
                  onSelect={(country) => {
                    setSelectedIso(country.iso);
                    setErrorMessage("");
                  }}
                />

                <div className="flex flex-1 items-center gap-2.5 px-3.5">
                  <Phone className="h-4 w-4 shrink-0 text-ink-muted" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={rawPhone}
                    onChange={(e) => {
                      setRawPhone(e.target.value);
                      setErrorMessage("");
                    }}
                    placeholder="801 234 5678"
                    className="w-full bg-transparent py-3.5 text-base font-medium text-ink placeholder:text-ink-muted outline-none"
                  />
                </div>
              </div>

              {errorMessage && (
                <p className="mt-2.5 text-xs font-semibold text-status-danger">
                  {errorMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand py-4 text-sm font-extrabold text-white shadow-lg shadow-brand/25 transition hover:bg-brand-hover disabled:opacity-60"
              >
                {isLoading ? (
                  <span>Sending OTP...</span>
                ) : (
                  <>
                    <span>Send Verification Code</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <p className="mt-5 text-center text-sm text-ink-secondary">
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage("");
                    setMode("login");
                  }}
                  className="font-bold text-brand hover:underline"
                >
                  Log In
                </button>
              </p>
            </form>
          )}

          {/* EMAIL & PASSWORD LOGIN */}
          {mode === "login" && (
            <form onSubmit={handlePasswordLogin}>
              <h1 className="text-2xl font-black tracking-tight text-ink sm:text-3xl">
                Welcome Back to <span className="text-brand">CodaExpress</span>
              </h1>
              <p className="mt-2 text-sm text-ink-secondary">
                Log in to keep your deliveries moving.
              </p>

              <div className="mt-6">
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
              </div>

              <div className="mt-4">
                <label className="mb-1.5 block text-xs font-semibold text-ink-secondary">
                  Password *
                </label>
                <div className="flex items-center gap-2.5 rounded-2xl border border-edge bg-subtle px-3.5 py-3.5 focus-within:border-brand">
                  <Lock className="h-4 w-4 shrink-0 text-ink-muted" />
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setErrorMessage("");
                    }}
                    placeholder="Enter your password"
                    className="w-full bg-transparent text-base font-medium text-ink placeholder:text-ink-muted outline-none sm:text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="text-ink-muted hover:text-ink"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 text-xs">
                <label className="flex cursor-pointer items-center gap-2 text-ink-secondary">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded accent-brand"
                  />
                  <span>Remember me</span>
                </label>

                <Link
                  href={`/auth/forgot-password?email=${encodeURIComponent(
                    email.trim().toLowerCase()
                  )}&currency=${currency}`}
                  className="font-bold text-brand hover:underline"
                >
                  Forgot password?
                </Link>
              </div>

              {errorMessage && (
                <div className="mt-4 rounded-xl border border-status-danger/30 bg-status-danger/10 px-3.5 py-2.5 text-xs font-semibold text-status-danger">
                  {errorMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand py-4 text-sm font-extrabold text-white shadow-lg shadow-brand/25 transition hover:bg-brand-hover disabled:opacity-60"
              >
                {isLoading ? (
                  "Logging in..."
                ) : (
                  <>
                    <span>Log In</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <p className="mt-5 text-center text-sm text-ink-secondary">
                Don&apos;t have an account?{" "}
                <button
                  type="button"
                  onClick={switchToPhoneSignup}
                  className="font-bold text-brand hover:underline"
                >
                  Sign Up
                </button>
              </p>
            </form>
          )}

          {/* Security Footer */}
          <div className="mt-7 flex items-start gap-2.5 border-t border-edge pt-5 text-xs text-ink-muted">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            <span>
              Phone OTP verification protects accounts from fake or unverified
              numbers before signup.
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-surface text-sm text-ink-muted">
          Loading CodaExpress...
        </div>
      }
    >
      <AuthPageContent />
    </Suspense>
  );
}
