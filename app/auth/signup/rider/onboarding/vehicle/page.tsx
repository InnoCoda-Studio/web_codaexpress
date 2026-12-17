"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bike,
  Car,
  Check,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import apiClient from "@/services/api";
import ThemeToggle from "@/components/ThemeToggle";
import {
  CurrencyCode,
  SUPPORTED_CURRENCIES,
  detectInitialCurrency,
} from "@/lib/currency";

export type VehicleType = "bicycle" | "motorcycle" | "car";

interface VehicleOption {
  id: VehicleType;
  name: string;
  description: string;
  badgeClass: string;
  icon: React.ComponentType<{ className?: string }>;
}

const VEHICLE_OPTIONS: VehicleOption[] = [
  {
    id: "bicycle",
    name: "Bicycle",
    description: "Lower earning, more freedom",
    badgeClass: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400",
    icon: Bike,
  },
  {
    id: "motorcycle",
    name: "Motorcycle",
    description: "Faster and more flexible",
    badgeClass: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
    icon: Bike,
  },
  {
    id: "car",
    name: "Car",
    description: "Higher earning, more space",
    badgeClass: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
    icon: Car,
  },
];

function RiderVehicleContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [currency, setCurrency] = useState<CurrencyCode>("NGN");
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleType | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const queryCurrency = searchParams.get("currency") as CurrencyCode | null;
    if (queryCurrency && queryCurrency in SUPPORTED_CURRENCIES) {
      setCurrency(queryCurrency);
      window.localStorage.setItem("coda_currency", queryCurrency);
    } else {
      setCurrency(detectInitialCurrency());
    }

    const queryVehicle = (searchParams.get("vehicle") || "").toLowerCase();
    if (
      queryVehicle === "bicycle" ||
      queryVehicle === "motorcycle" ||
      queryVehicle === "car"
    ) {
      setSelectedVehicle(queryVehicle);
    }
  }, [searchParams]);

  // Pre-fill previously saved vehicle choice when editing
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiClient.get("auth/users/me/");
        if (!active) return;
        const savedType = res.data?.rider_profile?.vehicle_type;
        if (savedType) {
          const normalized = String(savedType).toLowerCase() as VehicleType;
          if (["bicycle", "motorcycle", "car"].includes(normalized)) {
            setSelectedVehicle((prev) => prev || normalized);
          }
        }
      } catch (e) {
        console.log("Could not pre-fill vehicle choice:", e);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedVehicle) {
      setErrorMessage("Please select a vehicle type to proceed.");
      return;
    }

    setErrorMessage("");
    setIsSubmitting(true);

    try {
      await apiClient.patch("auth/riders/onboarding/", {
        vehicle_type: selectedVehicle.toUpperCase(),
      });

      const qs = new URLSearchParams();
      qs.set("vehicle", selectedVehicle);
      qs.set("currency", currency);
      const phone = searchParams.get("phone");
      if (phone) qs.set("phone", phone);

      router.push(
        `/auth/signup/rider/onboarding/vehicle-details?${qs.toString()}`
      );
    } catch (error) {
      console.error("Error saving vehicle selection:", error);
      if (axios.isAxiosError(error)) {
        const data = error.response?.data as
          | {
              vehicle_type?: string[];
              message?: string;
              error?: string;
              detail?: string;
            }
          | undefined;
        const apiMsg =
          data?.vehicle_type?.[0] || data?.message || data?.error || data?.detail;
        setErrorMessage(
          String(
            apiMsg ||
              "Failed to update vehicle selection. Please check your network."
          )
        );
      } else {
        setErrorMessage(
          "Failed to update vehicle selection. Please check your network."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const backHref = `/auth/signup/rider/onboarding/nin?currency=${currency}`;

  return (
    <div className="min-h-dvh bg-surface text-ink transition-colors">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-edge bg-header backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link
            href={backHref}
            className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-ink-secondary transition hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4 text-brand" />
            <span>Back</span>
          </Link>

          <Link href="/" className="inline-flex items-center gap-2">
            <img
              src="/images/codaexpress-logo.png"
              alt="CodaExpress logo"
              className="h-8 w-8 object-contain"
            />
            <span className="text-lg font-black tracking-tight text-ink">
              Coda<span className="text-brand">Express</span>
            </span>
          </Link>

          <ThemeToggle />
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-lg px-4 py-8 sm:py-12">
        <div className="rounded-3xl border border-edge bg-card p-6 shadow-xl shadow-slate-950/5 dark:shadow-black/50 sm:p-8">
          <span className="inline-block rounded-full bg-brand-light px-3.5 py-1 text-xs font-black uppercase tracking-wider text-brand">
            RIDER ONBOARDING
          </span>

          <h1 className="mt-4 text-2xl font-black leading-snug tracking-tight text-ink sm:text-3xl">
            What vehicle will you use
            <br />
            for delivery?
          </h1>

          <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary sm:text-base">
            Select the type of vehicle you&apos;ll be using. You can only choose
            one.
          </p>

          {errorMessage && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-status-danger/30 bg-status-danger/10 p-3 text-xs font-semibold text-status-danger">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleContinue} noValidate className="mt-6">
            <div className="space-y-3.5">
              {VEHICLE_OPTIONS.map((vehicle) => {
                const IconComponent = vehicle.icon;
                const isSelected = selectedVehicle === vehicle.id;

                return (
                  <button
                    key={vehicle.id}
                    type="button"
                    onClick={() => {
                      setSelectedVehicle(vehicle.id);
                      if (errorMessage) setErrorMessage("");
                    }}
                    className={`flex min-h-[88px] w-full items-center gap-4 rounded-2xl border p-4 text-left transition ${
                      isSelected
                        ? "border-2 border-brand bg-brand-light/40 shadow-sm"
                        : "border-edge bg-subtle hover:border-brand/60"
                    }`}
                  >
                    <div
                      className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl ${vehicle.badgeClass}`}
                    >
                      <IconComponent className="h-6 w-6" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold text-ink">
                          {vehicle.name}
                        </span>
                        {vehicle.id === "motorcycle" && (
                          <span className="rounded-md bg-brand-light px-2 py-0.5 text-[10px] font-extrabold uppercase text-brand">
                            Bike
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs font-medium text-ink-secondary sm:text-sm">
                        {vehicle.description}
                      </p>
                    </div>

                    {isSelected && (
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                        <Check className="h-4 w-4 stroke-[3]" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={!selectedVehicle || isSubmitting}
              className={`mt-8 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl py-4 text-sm font-extrabold text-white transition ${
                selectedVehicle && !isSubmitting
                  ? "bg-brand shadow-lg shadow-brand/25 hover:bg-brand-hover"
                  : "cursor-not-allowed bg-brand/40"
              }`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <span>Continue</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-7 flex items-start gap-2.5 border-t border-edge pt-5 text-xs text-ink-muted">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            <span>
              You can update your vehicle details later if your delivery setup
              changes.
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function RiderVehiclePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-surface text-sm text-ink-muted">
          Loading vehicle selection...
        </div>
      }
    >
      <RiderVehicleContent />
    </Suspense>
  );
}
