"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Clock,
  Globe,
  Info,
  MapPin,
  Package,
  ShoppingBag,
  ShoppingCart,
  User,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import {
  CurrencyCode,
  SUPPORTED_CURRENCIES,
  detectInitialCurrency,
} from "@/lib/currency";

const CUSTOMER_FEATURES = [
  { label: "Buy for me", Icon: ShoppingBag },
  { label: "Pickup & drop-off", Icon: MapPin },
  { label: "Send a rider", Icon: User },
  { label: "Track your orders", Icon: Clock },
];

const RIDER_FEATURES = [
  { label: "Accept delivery jobs", Icon: Briefcase },
  { label: "Shop for customers", Icon: ShoppingCart },
  { label: "Deliver packages", Icon: Package },
  { label: "Track your earnings", Icon: BarChart3 },
];

function RoleSelectionContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const phoneNumber = searchParams.get("phone") || "";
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

  const goToSignup = (role: "CUSTOMER" | "RIDER") => {
    const qs = new URLSearchParams();
    if (phoneNumber) qs.set("phone", phoneNumber);
    qs.set("role", role.toLowerCase());
    qs.set("currency", currency);

    const pickup = searchParams.get("pickup");
    const dropoff = searchParams.get("dropoff");
    const vehicle = searchParams.get("vehicle");
    if (pickup) qs.set("pickup", pickup);
    if (dropoff) qs.set("dropoff", dropoff);
    if (vehicle) qs.set("vehicle", vehicle);

    const path =
      role === "RIDER" ? "/auth/signup/rider" : "/auth/signup/customer";
    router.push(`${path}?${qs.toString()}`);
  };

  return (
    <div className="min-h-screen bg-surface text-ink transition-colors">
      {/* Top Header */}
      <header className="sticky top-0 z-20 border-b border-edge bg-header backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link
            href={`/auth/verify-otp?phone=${encodeURIComponent(phoneNumber)}&currency=${currency}`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary transition hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4 text-brand" />
            <span>Back</span>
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

      <main className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
        {/* Verified Phone Badge & Page Title */}
        <div className="max-w-2xl">
          {phoneNumber && (
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-status-success/30 bg-status-success/10 px-3 py-1 text-xs font-bold text-status-success">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Verified: {phoneNumber}</span>
            </div>
          )}

          <h1 className="text-3xl font-black tracking-tight text-ink sm:text-4xl">
            How will you use CodaExpress?
          </h1>
          <p className="mt-2.5 text-base text-ink-secondary sm:text-lg">
            Choose how you want to get started.
          </p>
        </div>

        {/* Role Cards Grid */}
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {/* CUSTOMER CARD */}
          <section className="flex flex-col justify-between rounded-3xl border border-edge bg-card p-6 shadow-lg shadow-slate-950/5 dark:shadow-black/40 sm:p-7">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-block rounded-full bg-brand-light px-4 py-1 text-xs font-black tracking-wide text-brand">
                  CUSTOMER
                </span>
                <Link
                  href={`/auth?mode=login&role=customer&currency=${currency}`}
                  className="text-xs font-semibold text-ink-muted hover:text-brand"
                >
                  Already registered? Log in
                </Link>
              </div>

              <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-2xl border border-edge bg-subtle p-2 sm:h-32 sm:w-32">
                  <img
                    src="/images/01_customer_signup_illustration.png"
                    alt="Customer delivery illustration"
                    className="h-full w-full object-contain"
                  />
                </div>

                <div>
                  <h2 className="text-xl font-black leading-snug text-ink sm:text-2xl">
                    I want to send and receive deliveries
                  </h2>
                </div>
              </div>

              <ul className="mt-6 space-y-3.5">
                {CUSTOMER_FEATURES.map(({ label, Icon }) => (
                  <li
                    key={label}
                    className="flex items-center gap-3.5 text-sm font-medium text-ink-secondary sm:text-base"
                  >
                    <Icon className="h-5 w-5 shrink-0 text-brand" />
                    <span>{label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => goToSignup("CUSTOMER")}
              className="mt-8 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-brand py-4 text-base font-bold text-white shadow-md shadow-brand/25 transition hover:bg-brand-hover"
            >
              <span>Continue as Customer</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          </section>

          {/* RIDER CARD */}
          <section className="flex flex-col justify-between rounded-3xl border border-edge bg-card p-6 shadow-lg shadow-slate-950/5 dark:shadow-black/40 sm:p-7">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-block rounded-full bg-rider-light px-4 py-1 text-xs font-black tracking-wide text-rider">
                  RIDER
                </span>
                <Link
                  href={`/auth?mode=login&role=rider&currency=${currency}`}
                  className="text-xs font-semibold text-ink-muted hover:text-rider"
                >
                  Already registered? Log in
                </Link>
              </div>

              <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-2xl border border-edge bg-subtle p-2 sm:h-32 sm:w-32">
                  <img
                    src="/images/bike-man-on-rider.png"
                    alt="Rider delivery illustration"
                    className="h-full w-full object-contain"
                  />
                </div>

                <div>
                  <h2 className="text-xl font-black leading-snug text-ink sm:text-2xl">
                    I want to deliver and earn
                  </h2>
                </div>
              </div>

              <ul className="mt-6 space-y-3.5">
                {RIDER_FEATURES.map(({ label, Icon }) => (
                  <li
                    key={label}
                    className="flex items-center gap-3.5 text-sm font-medium text-ink-secondary sm:text-base"
                  >
                    <Icon className="h-5 w-5 shrink-0 text-rider" />
                    <span>{label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => goToSignup("RIDER")}
              className="mt-8 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-rider py-4 text-base font-bold text-white shadow-md shadow-rider/25 transition hover:bg-rider-hover"
            >
              <span>Continue as Rider</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          </section>
        </div>

        {/* Bottom Info Note */}
        <div className="mt-8 flex items-center justify-center gap-2 text-center text-sm text-ink-muted">
          <Info className="h-4 w-4 shrink-0 text-ink-muted" />
          <span>You can change your account role later from your profile.</span>
        </div>
      </main>
    </div>
  );
}

export default function AuthRolePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-surface text-sm text-ink-muted">
          Loading roles...
        </div>
      }
    >
      <RoleSelectionContent />
    </Suspense>
  );
}
