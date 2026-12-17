"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bike,
  Car,
  CheckCircle2,
  Clock,
  Globe,
  Headphones,
  MapPin,
  Menu,
  Navigation,
  ShieldCheck,
  Users,
  X,
  Zap,
} from "lucide-react";

import {
  CurrencyCode,
  SUPPORTED_CURRENCIES,
  detectInitialCurrency,
  formatMoneyFromNGN,
} from "@/lib/currency";
import ThemeToggle from "@/components/ThemeToggle";
import IosInstallPrompt from "@/components/IosInstallPrompt";

type VehicleTier = "BICYCLE" | "MOTORCYCLE" | "CAR";

const VEHICLE_TIERS: {
  id: VehicleTier;
  label: string;
  minNGN: number;
  maxNGN: number;
  eta: string;
}[] = [
  {
    id: "BICYCLE",
    label: "Bicycle",
    minNGN: 1000,
    maxNGN: 1500,
    eta: "15 – 25 mins",
  },
  {
    id: "MOTORCYCLE",
    label: "Motorbike",
    minNGN: 1800,
    maxNGN: 2600,
    eta: "12 – 20 mins",
  },
  {
    id: "CAR",
    label: "Car / Van",
    minNGN: 3800,
    maxNGN: 5500,
    eta: "20 – 35 mins",
  },
];

function CodaExpressLogo() {
  return (
    <Link href="/" className="group inline-flex items-center gap-2.5">
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-brand/40 bg-card shadow-sm transition group-hover:border-brand">
        <svg viewBox="0 0 36 36" className="h-6 w-6" fill="none">
          <path
            d="M25.5 23.2A10 10 0 1 1 25.5 12.8"
            stroke="#E11D48"
            strokeWidth="3.3"
            strokeLinecap="round"
          />
          <path
            d="M15.5 20.5L27.5 8.5M27.5 8.5H20.5M27.5 8.5V15.5"
            stroke="currentColor"
            className="text-ink"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <span className="text-xl font-extrabold tracking-tight">
        <span className="text-ink">Coda</span>
        <span className="text-brand">Express</span>
      </span>
    </Link>
  );
}

export default function HomePage() {
  const [currency, setCurrency] = useState<CurrencyCode>("NGN");
  const [vehicle, setVehicle] = useState<VehicleTier>("BICYCLE");
  const [pickup, setPickup] = useState("Lekki Phase 1");
  const [dropoff, setDropoff] = useState("Ajah");
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);


  useEffect(() => {
    const detected = detectInitialCurrency();
    setCurrency(detected);
    setPickup(SUPPORTED_CURRENCIES[detected].samplePickup);
    setDropoff(SUPPORTED_CURRENCIES[detected].sampleDropoff);
  }, []);

  const handleCurrencyChange = (next: CurrencyCode) => {
    setCurrency(next);
    try {
      window.localStorage.setItem("coda_currency", next);
    } catch {
      // Ignore storage errors
    }
    setPickup(SUPPORTED_CURRENCIES[next].samplePickup);
    setDropoff(SUPPORTED_CURRENCIES[next].sampleDropoff);
  };

  const activeCfg = SUPPORTED_CURRENCIES[currency];
  const activeTier = useMemo(
    () => VEHICLE_TIERS.find((v) => v.id === vehicle) || VEHICLE_TIERS[0],
    [vehicle]
  );

  const distanceFactor = useMemo(() => {
    const len = pickup.trim().length + dropoff.trim().length || 14;
    return Math.max(0.85, Math.min(1.85, len / 18));
  }, [pickup, dropoff]);

  const formattedRange = `${formatMoneyFromNGN(
    activeTier.minNGN * distanceFactor,
    currency
  )} – ${formatMoneyFromNGN(activeTier.maxNGN * distanceFactor, currency)}`;

  const bookingHref = `/auth?role=customer&pickup=${encodeURIComponent(
    pickup
  )}&dropoff=${encodeURIComponent(dropoff)}&vehicle=${vehicle}&currency=${currency}`;

  return (
    <div className="min-h-dvh overflow-x-hidden bg-surface text-ink transition-colors selection:bg-brand selection:text-white">
      {/* Top Navigation */}
          {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-edge bg-header backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3.5 lg:px-8">
          <div className="shrink-0">
            <CodaExpressLogo />
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-8 text-sm font-medium text-ink-secondary md:flex">
            <a href="#estimator" className="transition hover:text-ink">
              Send a Package
            </a>
            <a href="#how-it-works" className="transition hover:text-ink">
              How It Works
            </a>
            <a href="#partners" className="transition hover:text-ink">
              Become a Rider
            </a>
          </nav>

          {/* Right Controls: Compact on Phone, Full on Desktop */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <div className="flex items-center rounded-full border border-edge bg-card px-2 py-1.5 text-xs font-semibold text-ink">
              <Globe className="mr-1 h-3.5 w-3.5 shrink-0 text-brand" />
              <select
                aria-label="Select currency"
                value={currency}
                onChange={(e) =>
                  handleCurrencyChange(e.target.value as CurrencyCode)
                }
                className="cursor-pointer bg-transparent text-xs font-bold text-ink outline-none"
              >
                {Object.values(SUPPORTED_CURRENCIES).map((c) => (
                  <option
                    key={c.code}
                    value={c.code}
                    className="bg-card text-ink"
                  >
                    {c.code}
                  </option>
                ))}
              </select>
            </div>

            <div className="shrink-0">
              <ThemeToggle />
            </div>

            <Link
              href="/auth?mode=login"
              className="hidden whitespace-nowrap rounded-full border border-edge bg-card px-4 py-2 text-xs font-semibold text-ink transition hover:bg-subtle sm:inline-flex"
            >
              Log In
            </Link>

            <Link
              href="/auth"
              className="whitespace-nowrap rounded-full bg-brand px-3 py-2 text-xs font-bold text-white shadow-md shadow-brand/25 transition hover:bg-brand-hover sm:px-5 sm:text-sm"
            >
              Get Started
            </Link>

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-edge bg-card text-ink transition hover:bg-subtle md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="border-t border-edge bg-card px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-3 text-sm font-semibold text-ink-secondary">
              <a
                href="#estimator"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 transition hover:bg-subtle hover:text-ink"
              >
                Send a Package
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 transition hover:bg-subtle hover:text-ink"
              >
                How It Works
              </a>
              <a
                href="#partners"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 transition hover:bg-subtle hover:text-ink"
              >
                Become a Rider
              </a>
              <div className="mt-1 flex items-center gap-2.5 border-t border-edge pt-3">
                <Link
                  href="/auth?mode=login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 rounded-xl border border-edge bg-subtle px-4 py-2.5 text-center text-xs font-bold text-ink"
                >
                  Log In
                </Link>
                <Link
                  href="/auth"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 rounded-xl bg-brand px-4 py-2.5 text-center text-xs font-extrabold text-white"
                >
                  Get Started
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>


      {/* Full-Bleed Hero with Theme-Aware Backdrop */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-brand-light/45 via-surface to-surface dark:from-brand/15 dark:via-surface dark:to-surface" />

        {/* Right Rider Artwork with Seamless Edge Blending */}
        {!heroImgFailed && (
          <div className="pointer-events-none absolute inset-y-0 right-0 w-full lg:w-[58%]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/bike-man-on-rider.png"
              alt="CodaExpress delivery rider on the move"
              onError={() => setHeroImgFailed(true)}
              className="h-full w-full object-cover object-top opacity-25 dark:opacity-55 lg:opacity-80 dark:lg:opacity-95"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-surface via-surface/85 to-surface/35 dark:via-surface/80 dark:to-transparent lg:via-surface/50" />
            <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-surface to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-surface via-surface/90 to-transparent" />
          </div>
        )}

        <div className="relative z-10 mx-auto max-w-7xl px-4 pb-12 pt-10 sm:px-6 sm:pt-16 lg:px-8 lg:pb-16 lg:pt-20">
          <div className="max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand-light px-3.5 py-1.5 text-xs font-semibold text-brand">
              <span className="h-2 w-2 animate-pulse rounded-full bg-brand" />
              Fast • Safe • Reliable Dispatch
            </div>

            <h1 className="text-4xl font-black leading-[1.06] tracking-tight text-ink sm:text-6xl lg:text-[64px]">
              Your city.
              <br />
              Your deliveries.
              <br />
              <span className="relative inline-block text-brand">
                On the move.
                <span className="mt-1 block h-1.5 w-full rounded-full bg-gradient-to-r from-brand via-brand/50 to-transparent" />
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-base leading-relaxed text-ink-secondary sm:text-lg">
              Get anything. Anywhere. Fast, safe and reliable dispatch built for
              customers, businesses, and riders.
            </p>

            {/* Primary Dual CTAs (Customer Crimson + Rider Sky Blue) */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/auth?role=customer"
                className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full bg-brand px-7 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-brand/30 transition hover:-translate-y-0.5 hover:bg-brand-hover"
              >
                Send a Delivery
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href="/auth?role=rider"
                className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full border border-edge bg-card px-7 py-3.5 text-sm font-bold text-ink shadow-sm transition hover:border-rider hover:text-rider"
              >
                Ride &amp; Earn
                <ArrowRight className="h-4 w-4 text-rider" />
              </Link>
            </div>

            {/* Compact Trust Strip */}
            <div className="mt-10 grid max-w-lg grid-cols-3 gap-3 border-t border-edge pt-6 sm:gap-4">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-light text-brand">
                  <Zap className="h-4 w-4" />
                </div>
                <span className="text-xs font-semibold leading-tight text-ink-secondary">
                  Instant Rider Match
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-light text-brand">
                  <Navigation className="h-4 w-4" />
                </div>
                <span className="text-xs font-semibold leading-tight text-ink-secondary">
                  Live GPS Tracking
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rider-light text-rider">
                  <Bike className="h-4 w-4" />
                </div>
                <span className="text-xs font-semibold leading-tight text-ink-secondary">
                  Bicycle, Bike &amp; Car Fleet
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Quick Fare Estimator */}
          <div
            id="estimator"
            className="mt-12 rounded-3xl border border-edge bg-card p-5 shadow-xl shadow-slate-950/5 dark:shadow-black/50 sm:p-7"
          >
            <div className="flex flex-col justify-between gap-4 border-b border-edge pb-5 md:flex-row md:items-center">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-light text-brand">
                  <Zap className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-ink sm:text-lg">
                    Quick Fare Estimator
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Instant quote in {activeCfg.code} • Switch currency anytime
                  </p>
                </div>
              </div>

              {/* Vehicle Selector Pills */}
              <div className="flex flex-wrap gap-2">
                {VEHICLE_TIERS.map((tier) => {
                  const selected = vehicle === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setVehicle(tier.id)}
                      className={`inline-flex min-h-[40px] items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
                        selected
                          ? "bg-brand text-white shadow-md shadow-brand/25"
                          : "border border-edge bg-subtle text-ink-secondary hover:border-brand/40 hover:text-ink"
                      }`}
                    >
                      {tier.id === "CAR" ? (
                        <Car className="h-3.5 w-3.5" />
                      ) : (
                        <Bike className="h-3.5 w-3.5" />
                      )}
                      {tier.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 grid items-center gap-4 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Pickup Location
                </label>
                <div className="flex items-center gap-2.5 rounded-2xl border border-edge bg-subtle px-3.5 py-3 focus-within:border-brand">
                  <MapPin className="h-4 w-4 shrink-0 text-status-success" />
                  <input
                    type="text"
                    value={pickup}
                    onChange={(e) => setPickup(e.target.value)}
                    placeholder="Enter pickup street or area"
                    className="w-full bg-transparent text-base font-medium text-ink placeholder:text-ink-muted outline-none sm:text-sm"
                  />
                </div>
              </div>

              <div className="lg:col-span-4">
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Drop-off Location
                </label>
                <div className="flex items-center gap-2.5 rounded-2xl border border-edge bg-subtle px-3.5 py-3 focus-within:border-brand">
                  <MapPin className="h-4 w-4 shrink-0 text-brand" />
                  <input
                    type="text"
                    value={dropoff}
                    onChange={(e) => setDropoff(e.target.value)}
                    placeholder="Enter destination street or area"
                    className="w-full bg-transparent text-base font-medium text-ink placeholder:text-ink-muted outline-none sm:text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-edge bg-subtle p-4 sm:flex-row sm:items-center lg:col-span-4">
                <div>
                  <p className="text-lg font-black text-brand sm:text-xl">
                    {formattedRange}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-muted">
                    <Clock className="h-3.5 w-3.5" />
                    Est. {activeTier.eta}
                  </p>
                </div>

                <Link
                  href={bookingHref}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-brand px-5 py-3 text-xs font-extrabold text-white shadow-md shadow-brand/25 transition hover:bg-brand-hover"
                >
                  Book Now
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="relative z-10 mx-auto max-w-7xl px-4 pb-24 pt-12 sm:px-6 lg:px-8">
        {/* How It Works */}
        <section id="how-it-works">
          <div className="flex items-center justify-center gap-4">
            <div className="h-px w-12 bg-edge sm:w-24" />
            <h2 className="text-center text-2xl font-black tracking-tight text-ink sm:text-3xl">
              How It Works
            </h2>
            <div className="h-px w-12 bg-edge sm:w-24" />
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                step: "1",
                title: "Set Pickup & Drop-off",
                desc: "Pin your exact street in seconds with instant fare transparency.",
                icon: MapPin,
              },
              {
                step: "2",
                title: "Match With a Nearby Rider",
                desc: "Bicycle, motorbike, or car dispatched automatically in real time.",
                icon: Bike,
              },
              {
                step: "3",
                title: "Track Live to Doorstep",
                desc: "Live map tracking, in-app chat, and PIN-verified handoff.",
                icon: CheckCircle2,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="relative rounded-3xl border border-edge bg-card p-6 text-center shadow-sm transition hover:border-brand/40"
                >
                  <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-brand text-xs font-black text-white">
                    {item.step}
                  </div>
                  <div className="mx-auto mt-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-light text-brand">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-base font-extrabold text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-ink-secondary sm:text-sm">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Dual Split Callout: Customers vs Riders */}
        <section id="partners" className="mt-16 grid gap-6 lg:grid-cols-2">
          <div className="flex flex-col justify-between rounded-3xl border border-edge bg-card p-7 shadow-sm">
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-light text-brand">
                <Users className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-xl font-black text-ink sm:text-2xl">
                For Customers &amp; Businesses
              </h3>
              <p className="mt-2.5 max-w-md text-sm leading-relaxed text-ink-secondary">
                Same-hour urban dispatch across {activeCfg.cityLabel} with
                transparent multi-currency fares, verified riders, and live GPS
                tracking.
              </p>
            </div>

            <div className="mt-7">
              <Link
                href="/auth?role=customer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand px-6 py-3 text-xs font-extrabold text-white shadow-md shadow-brand/25 transition hover:bg-brand-hover"
              >
                Send a Delivery
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-3xl border border-edge bg-card p-7 shadow-sm">
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rider-light text-rider">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-xl font-black text-ink sm:text-2xl">
                For Riders &amp; Car Owners
              </h3>
              <p className="mt-2.5 max-w-md text-sm leading-relaxed text-ink-secondary">
                Turn your bicycle, motorbike, or car into daily income with
                flexible hours, fair distance payouts, and instant wallet
                withdrawals.
              </p>
            </div>

            <div className="mt-7">
              <Link
                href="/auth?role=rider"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-rider px-6 py-3 text-xs font-extrabold text-white shadow-md shadow-rider/25 transition hover:bg-rider-hover"
              >
                Start Earning
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-edge bg-card">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 py-8 text-center sm:flex-row sm:px-6 sm:text-left lg:px-8">
          <div>
            <CodaExpressLogo />
            <p className="mt-1.5 text-xs text-ink-muted">codaexpress.ng</p>
          </div>

          <div className="flex items-center gap-6 text-xs font-medium text-ink-muted">
            <Link href="/terms" className="transition hover:text-ink">
              Terms of Service
            </Link>
            <Link href="/privacy" className="transition hover:text-ink">
              Privacy Policy
            </Link>
          </div>

          <div className="flex items-center gap-2.5 text-xs text-ink-secondary">
            <Headphones className="h-4 w-4 text-brand" />
            <span>
              Support:{" "}
              <strong className="font-bold text-ink">
                {activeCfg.supportPhone}
              </strong>
            </span>
          </div>
        </div>
      </footer>

      <IosInstallPrompt />
    </div>
  );
}
