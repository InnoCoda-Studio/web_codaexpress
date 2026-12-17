"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Bike,
  Car,
  CheckCircle2,
  Clock,
  Globe,
  LogOut,
  MapPin,
  Package,
  ShieldCheck,
  Zap,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import {
  CurrencyCode,
  SUPPORTED_CURRENCIES,
  detectInitialCurrency,
  formatMoneyFromNGN,
} from "@/lib/currency";

type VehicleTier = "BICYCLE" | "MOTORCYCLE" | "CAR";

interface BookingItem {
  id: string;
  pickup: string;
  dropoff: string;
  vehicle: VehicleTier;
  fareNGN: number;
  status: "Searching Rider" | "Rider Assigned" | "In Transit" | "Delivered";
  createdAt: string;
}

const VEHICLES: {
  id: VehicleTier;
  label: string;
  minNGN: number;
  maxNGN: number;
  eta: string;
}[] = [
  { id: "BICYCLE", label: "Bicycle", minNGN: 1000, maxNGN: 1500, eta: "15–25 min" },
  { id: "MOTORCYCLE", label: "Motorbike", minNGN: 1800, maxNGN: 2600, eta: "12–20 min" },
  { id: "CAR", label: "Car / Van", minNGN: 3800, maxNGN: 5500, eta: "20–35 min" },
];

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [currency, setCurrency] = useState<CurrencyCode>("NGN");
  const [pickup, setPickup] = useState("Lekki Phase 1");
  const [dropoff, setDropoff] = useState("Ajah");
  const [vehicle, setVehicle] = useState<VehicleTier>("BICYCLE");
  const [packageNote, setPackageNote] = useState("");
  const [isBooking, setIsBooking] = useState(false);
  const [bookings, setBookings] = useState<BookingItem[]>([
    {
      id: "CEX-2041",
      pickup: "Lekki Phase 1",
      dropoff: "Ikate",
      vehicle: "BICYCLE",
      fareNGN: 1300,
      status: "Delivered",
      createdAt: "Today, 9:15 AM",
    },
  ]);

  useEffect(() => {
    const queryCurrency = searchParams.get("currency") as CurrencyCode | null;
    if (queryCurrency && queryCurrency in SUPPORTED_CURRENCIES) {
      setCurrency(queryCurrency);
      window.localStorage.setItem("coda_currency", queryCurrency);
    } else {
      setCurrency(detectInitialCurrency());
    }

    const qPickup = searchParams.get("pickup");
    const qDropoff = searchParams.get("dropoff");
    const qVehicle = searchParams.get("vehicle") as VehicleTier | null;
    if (qPickup) setPickup(qPickup);
    if (qDropoff) setDropoff(qDropoff);
    if (qVehicle && ["BICYCLE", "MOTORCYCLE", "CAR"].includes(qVehicle)) {
      setVehicle(qVehicle);
    }
  }, [searchParams]);

  const activeVehicle = useMemo(
    () => VEHICLES.find((v) => v.id === vehicle) || VEHICLES[0],
    [vehicle]
  );

  const estimatedFareNGN = useMemo(() => {
    const factor = Math.max(
      0.85,
      Math.min(1.85, (pickup.trim().length + dropoff.trim().length || 14) / 18)
    );
    return Math.round(((activeVehicle.minNGN + activeVehicle.maxNGN) / 2) * factor);
  }, [activeVehicle, pickup, dropoff]);

  const handleBookDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickup.trim() || !dropoff.trim()) return;
    setIsBooking(true);

    window.setTimeout(() => {
      const next: BookingItem = {
        id: `CEX-${Math.floor(2100 + Math.random() * 800)}`,
        pickup: pickup.trim(),
        dropoff: dropoff.trim(),
        vehicle,
        fareNGN: estimatedFareNGN,
        status: "Searching Rider",
        createdAt: "Just now",
      };
      setBookings((prev) => [next, ...prev]);
      setPackageNote("");
      setIsBooking(false);
    }, 600);
  };

  const handleLogout = () => {
    window.localStorage.removeItem("access_token");
    window.localStorage.removeItem("refresh_token");
    window.localStorage.removeItem("user_role");
    router.push("/auth?mode=login");
  };

  return (
    <div className="min-h-dvh bg-surface text-ink transition-colors">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-edge bg-header backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <Link href="/" className="text-lg font-black tracking-tight text-ink">
            Coda<span className="text-brand">Express</span>
          </Link>

          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-full border border-edge bg-card px-2.5 py-1.5 text-xs font-bold text-ink">
              <Globe className="mr-1.5 h-3.5 w-3.5 text-brand" />
              <select
                aria-label="Currency"
                value={currency}
                onChange={(e) => {
                  const next = e.target.value as CurrencyCode;
                  setCurrency(next);
                  window.localStorage.setItem("coda_currency", next);
                }}
                className="bg-transparent outline-none"
              >
                {Object.values(SUPPORTED_CURRENCIES).map((c) => (
                  <option key={c.code} value={c.code} className="bg-card text-ink">
                    {c.code}
                  </option>
                ))}
              </select>
            </div>

            <ThemeToggle />

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-edge bg-card px-3 text-xs font-semibold text-ink-secondary transition hover:text-brand"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12">
        {/* Left: New Delivery Booking Form */}
        <section className="rounded-3xl border border-edge bg-card p-6 shadow-sm lg:col-span-7">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-light text-brand">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-black text-ink sm:text-2xl">
                Send a Delivery
              </h1>
              <p className="text-xs text-ink-muted">
                Instant dispatch • Transparent pricing in {currency}
              </p>
            </div>
          </div>

          <form onSubmit={handleBookDelivery} className="mt-6 space-y-4">
            <div className="rounded-2xl border border-edge bg-subtle px-4 py-3 focus-within:border-brand">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Pickup Location
              </label>
              <div className="mt-1 flex items-center gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-status-success" />
                <input
                  type="text"
                  value={pickup}
                  onChange={(e) => setPickup(e.target.value)}
                  placeholder="Enter pickup address"
                  className="w-full bg-transparent text-base font-medium text-ink outline-none sm:text-sm"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-edge bg-subtle px-4 py-3 focus-within:border-brand">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Drop-off Location
              </label>
              <div className="mt-1 flex items-center gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-brand" />
                <input
                  type="text"
                  value={dropoff}
                  onChange={(e) => setDropoff(e.target.value)}
                  placeholder="Enter destination address"
                  className="w-full bg-transparent text-base font-medium text-ink outline-none sm:text-sm"
                />
              </div>
            </div>

            <div>
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-ink-muted">
                Choose Vehicle
              </span>
              <div className="grid grid-cols-3 gap-2.5">
                {VEHICLES.map((v) => {
                  const active = v.id === vehicle;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setVehicle(v.id)}
                      className={`flex flex-col items-center justify-center rounded-2xl border p-3 text-center transition ${
                        active
                          ? "border-brand bg-brand-light text-brand"
                          : "border-edge bg-subtle text-ink-secondary hover:border-brand/40"
                      }`}
                    >
                      {v.id === "CAR" ? (
                        <Car className="h-5 w-5" />
                      ) : (
                        <Bike className="h-5 w-5" />
                      )}
                      <span className="mt-1.5 text-xs font-bold">{v.label}</span>
                      <span className="mt-0.5 text-[10px] opacity-80">
                        {v.eta}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-edge bg-subtle px-4 py-3 focus-within:border-brand">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Package Note (Optional)
              </label>
              <div className="mt-1 flex items-center gap-2.5">
                <Package className="h-4 w-4 shrink-0 text-ink-muted" />
                <input
                  type="text"
                  value={packageNote}
                  onChange={(e) => setPackageNote(e.target.value)}
                  placeholder="e.g. Fragile box, call on arrival"
                  className="w-full bg-transparent text-base font-medium text-ink outline-none sm:text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-edge bg-subtle p-4">
              <div>
                <p className="text-xs font-semibold text-ink-muted">
                  Estimated Fare
                </p>
                <p className="text-xl font-black text-brand">
                  {formatMoneyFromNGN(estimatedFareNGN, currency)}
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-ink-secondary">
                <Clock className="h-4 w-4" />
                <span>{activeVehicle.eta}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isBooking}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand py-4 text-sm font-extrabold text-white shadow-lg shadow-brand/25 transition hover:bg-brand-hover disabled:opacity-60"
            >
              <span>
                {isBooking ? "Matching Nearby Rider..." : "Request Rider Now"}
              </span>
              {!isBooking && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>
        </section>

        {/* Right: Active & Recent Deliveries */}
        <aside className="space-y-4 lg:col-span-5">
          <div className="rounded-3xl border border-edge bg-card p-6 shadow-sm">
            <h2 className="text-base font-black text-ink">Your Deliveries</h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Track live requests and completed drop-offs
            </p>

            <div className="mt-4 space-y-3">
              {bookings.map((b) => (
                <div
                  key={b.id}
                  className="rounded-2xl border border-edge bg-subtle p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-ink">{b.id}</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        b.status === "Delivered"
                          ? "bg-status-success/15 text-status-success"
                          : "bg-brand-light text-brand"
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {b.status}
                    </span>
                  </div>

                  <p className="mt-2 text-xs font-semibold text-ink-secondary">
                    {b.pickup} → {b.dropoff}
                  </p>

                  <div className="mt-2 flex items-center justify-between text-[11px] text-ink-muted">
                    <span>
                      {b.vehicle} • {b.createdAt}
                    </span>
                    <strong className="font-bold text-ink">
                      {formatMoneyFromNGN(b.fareNGN, currency)}
                    </strong>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl border border-edge bg-card p-4 text-xs text-ink-muted">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            <span>
              Every CodaExpress delivery includes PIN-verified handoff and
              real-time rider contact.
            </span>
          </div>
        </aside>
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-surface text-sm text-ink-muted">
          Loading dashboard...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
