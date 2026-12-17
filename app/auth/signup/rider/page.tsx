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
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";
import apiClient from "@/services/api";
import ThemeToggle from "@/components/ThemeToggle";
import {
  clearVerifiedPhoneFromSession,
  isPhoneVerifiedInSession,
} from "@/lib/phoneVerificationGuard";
import {
  CurrencyCode,
  SUPPORTED_CURRENCIES,
  detectInitialCurrency,
} from "@/lib/currency";

function buildOnboardingUrl(params: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  currency: CurrencyCode;
}) {
  const qs = new URLSearchParams();
  qs.set("first_name", params.firstName);
  qs.set("last_name", params.lastName);
  qs.set("email", params.email);
  qs.set("phone", params.phone);
  qs.set("currency", params.currency);
  return `/auth/signup/rider/onboarding?${qs.toString()}`;
}

function RiderSignupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const verifiedPhone = searchParams.get("phone") || "";
  const [currency, setCurrency] = useState<CurrencyCode>("NGN");
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [firstNameError, setFirstNameError] = useState("");
  const [lastNameError, setLastNameError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");
  const [signupError, setSignupError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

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
    if (!verifiedPhone || !isPhoneVerifiedInSession(verifiedPhone)) {
      setIsPhoneVerified(false);
      const redirectQs = new URLSearchParams();
      redirectQs.set("role", "rider");
      redirectQs.set("currency", currency);
      router.replace(`/auth?${redirectQs.toString()}`);
      return;
    }
    setIsPhoneVerified(true);
  }, [verifiedPhone, currency, router]);

  const handleRiderSignup = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!verifiedPhone || !isPhoneVerifiedInSession(verifiedPhone)) {
      setSignupError(
        "Please verify your phone number via OTP before registering."
      );
      router.replace(`/auth?role=rider&currency=${currency}`);
      return;
    }

    setFirstNameError("");
    setLastNameError("");
    setEmailError("");
    setPasswordError("");
    setConfirmPasswordError("");
    setSignupError("");

    let hasError = false;

    if (!firstName.trim()) {
      setFirstNameError("First name is required.");
      hasError = true;
    }

    if (!lastName.trim()) {
      setLastNameError("Last name is required.");
      hasError = true;
    }

    if (!email.trim()) {
      setEmailError("Email address is required.");
      hasError = true;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError("Please enter a valid email address.");
      hasError = true;
    }

    if (!password) {
      setPasswordError("Password is required.");
      hasError = true;
    } else if (password.length < 6) {
      setPasswordError("Password must be at least 6 characters.");
      hasError = true;
    }

    if (!confirmPassword) {
      setConfirmPasswordError("Please confirm your password.");
      hasError = true;
    } else if (password !== confirmPassword) {
      setConfirmPasswordError("Passwords do not match.");
      hasError = true;
    }

    if (hasError) return;

    try {
      setIsLoading(true);

      const cleanFirst = firstName.trim();
      const cleanLast = lastName.trim();
      const cleanEmail = email.trim().toLowerCase();

      const response = await apiClient.post("/auth/register/", {
        phone_number: verifiedPhone,
        first_name: cleanFirst,
        last_name: cleanLast,
        email: cleanEmail,
        password,
        role: "RIDER",
      });

      clearVerifiedPhoneFromSession();

      const data = response.data || {};
      window.localStorage.setItem("saved_email", cleanEmail);
      window.localStorage.setItem("user_role", "RIDER");
      window.localStorage.setItem(
        "rider_signup_profile",
        JSON.stringify({
          first_name: cleanFirst,
          last_name: cleanLast,
          email: cleanEmail,
          phone_number: verifiedPhone,
        })
      );

      const onboardingTarget = buildOnboardingUrl({
        firstName: cleanFirst,
        lastName: cleanLast,
        email: cleanEmail,
        phone: verifiedPhone,
        currency,
      });

      if (data.access && data.refresh) {
        window.localStorage.setItem("access_token", data.access);
        window.localStorage.setItem("refresh_token", data.refresh);
        router.push(onboardingTarget);
      } else {
        router.push(
          `/auth?mode=login&role=rider&email=${encodeURIComponent(
            cleanEmail
          )}&next=${encodeURIComponent(onboardingTarget)}&currency=${currency}`
        );
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const data = error.response?.data;
        if (data) {
          const parseMsg = (field: unknown) =>
            Array.isArray(field) ? String(field[0]) : String(field || "");

          if (data.first_name) setFirstNameError(parseMsg(data.first_name));
          if (data.last_name) setLastNameError(parseMsg(data.last_name));
          if (data.email) setEmailError(parseMsg(data.email));
          if (data.password) setPasswordError(parseMsg(data.password));

          if (data.phone_number) {
            setSignupError(`Phone Number: ${parseMsg(data.phone_number)}`);
          } else if (data.detail || data.message || data.non_field_errors) {
            setSignupError(
              parseMsg(data.detail || data.message || data.non_field_errors)
            );
          } else if (
            !data.first_name &&
            !data.last_name &&
            !data.email &&
            !data.password
          ) {
            setSignupError("Registration failed. Please check your details.");
          }
        } else {
          setSignupError("Unable to connect to server. Please check network.");
        }
      } else {
        setSignupError("Something went wrong. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (!isPhoneVerified) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-surface px-4 text-sm text-ink-secondary">
        Verifying phone number session...
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-surface text-ink transition-colors">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-edge bg-header backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link
            href={`/auth/role?role=rider&phone=${encodeURIComponent(
              verifiedPhone
            )}&currency=${currency}`}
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

      <main className="mx-auto max-w-lg px-4 py-8 sm:py-12">
        <div className="rounded-3xl border border-edge bg-card p-6 shadow-xl shadow-slate-950/5 dark:shadow-black/40 sm:p-8">
          {/* Illustration */}
          <div className="flex justify-center">
            <img
              src="/images/02_rider_signup_illustration.png"
              alt="CodaExpress rider account setup"
              className="h-44 w-64 object-contain"
            />
          </div>

          <span className="mt-4 inline-block rounded-full bg-brand-light px-4 py-1 text-xs font-black tracking-wide text-brand">
            RIDER
          </span>

          <h1 className="mt-3 text-3xl font-black tracking-tight text-ink sm:text-4xl">
            Create Your Rider Account
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary sm:text-base">
            Start your journey with CodaExpress. Fill in the details below to get
            started.
          </p>

          <form
            onSubmit={handleRiderSignup}
            noValidate
            className="mt-7 space-y-4"
          >
            {/* First Name */}
            <div className="rounded-2xl border border-edge bg-subtle px-4 py-3 focus-within:border-brand">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-card text-ink-muted">
                  <User className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-ink">
                    First Name <span className="text-brand">*</span>
                  </label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Enter your first name"
                    className="mt-1 w-full bg-transparent text-base text-ink placeholder:text-ink-muted outline-none sm:text-sm"
                  />
                </div>
              </div>
              {firstNameError && (
                <p className="mt-2 text-xs font-medium text-status-danger">
                  {firstNameError}
                </p>
              )}
            </div>

            {/* Last Name */}
            <div className="rounded-2xl border border-edge bg-subtle px-4 py-3 focus-within:border-brand">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-card text-ink-muted">
                  <User className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-ink">
                    Last Name <span className="text-brand">*</span>
                  </label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Enter your last name"
                    className="mt-1 w-full bg-transparent text-base text-ink placeholder:text-ink-muted outline-none sm:text-sm"
                  />
                </div>
              </div>
              {lastNameError && (
                <p className="mt-2 text-xs font-medium text-status-danger">
                  {lastNameError}
                </p>
              )}
            </div>

            {/* Email */}
            <div className="rounded-2xl border border-edge bg-subtle px-4 py-3 focus-within:border-brand">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-card text-ink-muted">
                  <Mail className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-ink">
                    Email Address <span className="text-brand">*</span>
                  </label>
                  <input
                    type="email"
                    autoCapitalize="none"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 w-full bg-transparent text-base text-ink placeholder:text-ink-muted outline-none sm:text-sm"
                  />
                </div>
              </div>
              {emailError && (
                <p className="mt-2 text-xs font-medium text-status-danger">
                  {emailError}
                </p>
              )}
            </div>

            {/* Password */}
            <div className="rounded-2xl border border-edge bg-subtle px-4 py-3 focus-within:border-brand">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-ink">
                  Password <span className="text-brand">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-ink-muted hover:text-ink"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a password"
                className="mt-1.5 w-full bg-transparent text-base text-ink placeholder:text-ink-muted outline-none sm:text-sm"
              />
              {passwordError && (
                <p className="mt-2 text-xs font-medium text-status-danger">
                  {passwordError}
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div className="rounded-2xl border border-edge bg-subtle px-4 py-3 focus-within:border-brand">
              <label className="block text-xs font-semibold text-ink">
                Confirm Password <span className="text-brand">*</span>
              </label>
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm your password"
                className="mt-1.5 w-full bg-transparent text-base text-ink placeholder:text-ink-muted outline-none sm:text-sm"
              />
              {confirmPasswordError && (
                <p className="mt-2 text-xs font-medium text-status-danger">
                  {confirmPasswordError}
                </p>
              )}
            </div>

            {/* Verified Phone (Read-only) */}
            <div className="rounded-2xl border border-edge bg-subtle/80 px-4 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-card text-ink-muted">
                  <Phone className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-semibold text-ink">Phone Number</p>
                  <p className="mt-1 text-sm font-medium text-ink-secondary">
                    {verifiedPhone}
                  </p>
                </div>
                <Lock className="h-4 w-4 shrink-0 text-ink-muted" />
              </div>
              <p className="mt-2.5 pl-[52px] text-xs text-ink-muted">
                Your verified phone number (cannot be changed)
              </p>
            </div>

            {/* Global Error Notice */}
            {signupError && (
              <div className="rounded-xl border border-status-danger/30 bg-status-danger/10 px-4 py-3 text-sm font-medium text-status-danger">
                {signupError}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="mt-2 flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl bg-brand py-4 text-base font-bold text-white shadow-lg shadow-brand/25 transition hover:bg-brand-hover disabled:opacity-60"
            >
              <span>{isLoading ? "Creating account..." : "Continue"}</span>
              {!isLoading && <ArrowRight className="h-5 w-5" />}
            </button>
          </form>

          {/* Log In Redirect */}
          <p className="mt-5 text-center text-sm text-ink-secondary">
            Already have an account?{" "}
            <Link
              href={`/auth?mode=login&role=rider&currency=${currency}`}
              className="font-bold text-brand hover:underline"
            >
              Log in
            </Link>
          </p>

          {/* Security Footer */}
          <div className="mt-8 flex items-start gap-2.5 border-t border-edge pt-5 text-xs leading-relaxed text-ink-muted">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            <span>
              Your information is secure and will only be used to create your
              CodaExpress account.
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function RiderSignupPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-surface text-sm text-ink-muted">
          Loading rider signup...
        </div>
      }
    >
      <RiderSignupContent />
    </Suspense>
  );
}
