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
  Loader2,
  LocateFixed,
  Lock,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import apiClient from "@/services/api";
import ThemeToggle from "@/components/ThemeToggle";
import {
  CurrencyCode,
  SUPPORTED_CURRENCIES,
  detectInitialCurrency,
} from "@/lib/currency";

interface RiderInfoData {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  residential_address: string;
}

function RiderOnboardingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [currency, setCurrency] = useState<CurrencyCode>("NGN");
  // 0 = Welcome ("Get Started"), 1 = Your Information, 2+ = Next onboarding steps
  const [step, setStep] = useState<number>(0);

  const [firstName, setFirstName] = useState(
    searchParams.get("first_name") || ""
  );
  const [lastName, setLastName] = useState(searchParams.get("last_name") || "");
  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [phone, setPhone] = useState(searchParams.get("phone") || "");
  const [address, setAddress] = useState("");

  const [errorMessage, setErrorMessage] = useState("");
  const [isLocating, setIsLocating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedRiderInfo, setSavedRiderInfo] = useState<RiderInfoData | null>(
    null
  );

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
    let active = true;
    (async () => {
      try {
        const res = await apiClient.get("auth/users/me/");
        if (!active) return;
        const user = res.data;
        if (user) {
          setFirstName((prev) => prev || user.first_name || "");
          setLastName((prev) => prev || user.last_name || "");
          setEmail((prev) => prev || user.email || "");
          setPhone((prev) => prev || user.phone_number || "");
          setAddress(
            (prev) => prev || user.rider_profile?.residential_address || ""
          );
        }
      } catch (e) {
        console.log("Could not pre-fill user profile:", e);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleBackClick = () => {
    setErrorMessage("");
    if (step > 0) {
      setStep((prev) => prev - 1);
      return;
    }
    router.push(`/auth?mode=login&role=rider&currency=${currency}`);
  };

  const handleDetectLocation = () => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      setErrorMessage(
        "Geolocation is not supported in this browser. Please type your address manually."
      );
      return;
    }

    setErrorMessage("");
    setIsLocating(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
          );
          if (response.ok) {
            const data = await response.json();
            const addr = data.address || {};
            const formattedAddress = [
              addr.road || addr.pedestrian || addr.neighbourhood,
              addr.suburb || addr.city_district || addr.county,
              addr.city || addr.town || addr.state || "Lagos",
            ]
              .filter(Boolean)
              .join(", ");

            if (formattedAddress) {
              setAddress(formattedAddress);
              setIsLocating(false);
              return;
            }
          }
          setAddress(`${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
        } catch {
          setAddress(`${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
        } finally {
          setIsLocating(false);
        }
      },
      (geoError) => {
        setIsLocating(false);
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setErrorMessage(
            "Location permission was denied. Please allow location access or enter your address manually."
          );
        } else {
          setErrorMessage(
            "Failed to fetch your current location. Please check your GPS or enter your address manually."
          );
        }
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  const handleSaveInfo = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !email.trim() ||
      !address.trim()
    ) {
      setErrorMessage("Please ensure all fields are filled out correctly.");
      return;
    }

    setErrorMessage("");
    setIsSaving(true);

    try {
      await apiClient.patch("auth/users/me/", {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim().toLowerCase(),
      });

      await apiClient.patch("auth/riders/onboarding/", {
        residential_address: address.trim(),
      });

      const infoPayload: RiderInfoData = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone,
        email: email.trim().toLowerCase(),
        residential_address: address.trim(),
      };

      setSavedRiderInfo(infoPayload);
      setStep(2);
    } catch (error) {
      console.error("Error saving personal info:", error);
      if (axios.isAxiosError(error)) {
        const data = error.response?.data as
          | {
              error?: string;
              detail?: string;
              email?: string[];
            }
          | undefined;
        const apiMsg =
          data?.error ||
          data?.detail ||
          data?.email?.[0] ||
          "Failed to save your information. Please check your connection.";
        setErrorMessage(String(apiMsg));
      } else {
        setErrorMessage(
          "Failed to save your information. Please check your connection."
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-dvh bg-surface text-ink transition-colors">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-edge bg-header backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={handleBackClick}
            className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-ink-secondary transition hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4 text-brand" />
            <span>Back</span>
          </button>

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
          {step === 0 && (
            <>
              <div className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand-light px-3.5 py-1 text-xs font-black uppercase tracking-wider text-brand">
                <Bike className="h-3.5 w-3.5" />
                <span>Rider Onboarding</span>
              </div>

              <h1 className="mt-4 text-3xl font-black leading-tight tracking-tight text-ink sm:text-4xl">
                Welcome to
                <br />
                Coda<span className="text-brand">Express</span>!
              </h1>

              <p className="mt-3 text-sm leading-relaxed text-ink-secondary sm:text-base">
                You&apos;re almost ready to start earning. Let&apos;s set up
                your rider profile and get you ready for your first delivery.
              </p>

              <div className="mt-6 flex items-center justify-center rounded-2xl border border-edge bg-subtle p-4">
                <img
                  src="/images/02_rider_signup_illustration copy.png"
                  alt="CodaExpress rider welcome illustration"
                  className="h-56 w-full object-contain sm:h-64"
                />
              </div>

              <button
                type="button"
                onClick={() => setStep(1)}
                className="mt-7 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand py-4 text-sm font-extrabold text-white shadow-lg shadow-brand/25 transition hover:bg-brand-hover"
              >
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <p className="mt-4 text-center text-xs text-ink-muted">
                It only takes a few minutes to complete your profile.
              </p>

              <div className="mt-7 flex items-start gap-2.5 border-t border-edge pt-5 text-xs text-ink-muted">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <span>
                  Your verification details help keep riders, customers, and
                  deliveries safe across every route.
                </span>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-block rounded-full bg-brand-light px-3.5 py-1 text-xs font-black tracking-wide text-brand">
                  STEP 1 OF ONBOARDING
                </span>
              </div>

              <h1 className="mt-4 text-2xl font-black tracking-tight text-ink sm:text-3xl">
                Your Information
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary sm:text-base">
                Confirm your signup details. Edit if anything is incorrect.
              </p>

              {errorMessage && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-status-danger/30 bg-status-danger/10 p-3 text-xs font-semibold text-status-danger">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleSaveInfo} noValidate className="mt-6 space-y-5">
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-ink-secondary">
                    First Name
                  </label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Enter your first name"
                    className="h-13 w-full rounded-xl border border-edge bg-subtle px-4 text-sm font-medium text-ink placeholder:text-ink-muted outline-none transition focus:border-brand"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-ink-secondary">
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Enter your last name"
                    className="h-13 w-full rounded-xl border border-edge bg-subtle px-4 text-sm font-medium text-ink placeholder:text-ink-muted outline-none transition focus:border-brand"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-ink-secondary">
                    Phone Number (Verified)
                  </label>
                  <div className="flex h-13 w-full items-center justify-between gap-2 rounded-xl border border-edge bg-subtle/70 px-4">
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <Lock className="h-4 w-4 shrink-0 text-ink-muted" />
                      <input
                        type="text"
                        value={phone}
                        readOnly
                        aria-label="Verified Phone Number"
                        className="w-full bg-transparent text-sm font-medium text-ink-muted outline-none"
                      />
                    </div>
                    <span className="shrink-0 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      Verified
                    </span>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-ink-secondary">
                    Email Address
                  </label>
                  <input
                    type="email"
                    autoCapitalize="none"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-13 w-full rounded-xl border border-edge bg-subtle px-4 text-sm font-medium text-ink placeholder:text-ink-muted outline-none transition focus:border-brand"
                  />
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
                      Residential Address{" "}
                      <span className="text-status-danger">*</span>
                    </label>

                    <button
                      type="button"
                      onClick={handleDetectLocation}
                      disabled={isLocating}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-edge bg-subtle px-2.5 py-1.5 text-xs font-bold text-brand transition hover:border-brand disabled:opacity-60"
                    >
                      {isLocating ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <LocateFixed className="h-3.5 w-3.5" />
                      )}
                      <span>{isLocating ? "Locating..." : "Auto-Detect"}</span>
                    </button>
                  </div>

                  <div className="flex h-13 w-full items-center gap-2.5 rounded-xl border border-edge bg-subtle px-4 focus-within:border-brand">
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="e.g. 14 Admiralty Way, Lekki Phase 1"
                      className="w-full bg-transparent text-sm font-medium text-ink placeholder:text-ink-muted outline-none"
                    />
                    <MapPin className="h-5 w-5 shrink-0 text-brand" />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="mt-6 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-brand py-4 text-sm font-extrabold text-white shadow-lg shadow-brand/25 transition hover:bg-brand-hover disabled:opacity-60"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Saving Info...</span>
                    </>
                  ) : (
                    <>
                      <span>Continue</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            </>
          )}

          {step >= 2 && (
            <div className="space-y-3">
              <span className="inline-block rounded-full bg-brand-light px-3.5 py-1 text-xs font-black tracking-wide text-brand">
                STEP {step}
              </span>
              <h2 className="text-2xl font-black text-ink">
                Personal Info Saved
              </h2>
              <p className="text-sm text-ink-secondary">
                Ready for the next screen for{" "}
                <strong className="text-ink">
                  {savedRiderInfo?.firstName} {savedRiderInfo?.lastName}
                </strong>
                . Send over your next onboarding screen whenever you&apos;re
                ready.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default function RiderOnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-surface text-sm text-ink-muted">
          Loading rider onboarding...
        </div>
      }
    >
      <RiderOnboardingContent />
    </Suspense>
  );
}
