"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import { CurrencyCode } from "@/lib/currency";

export interface CountryCallingItem {
  iso: string;
  name: string;
  callingCode: string; // without '+'
  currency: CurrencyCode;
}

export const COUNTRY_CALLING_LIST: CountryCallingItem[] = [
  { iso: "NG", name: "Nigeria", callingCode: "234", currency: "NGN" },
  { iso: "GH", name: "Ghana", callingCode: "233", currency: "GHS" },
  { iso: "KE", name: "Kenya", callingCode: "254", currency: "KES" },
  { iso: "ZA", name: "South Africa", callingCode: "27", currency: "ZAR" },
  { iso: "UG", name: "Uganda", callingCode: "256", currency: "KES" },
  { iso: "TZ", name: "Tanzania", callingCode: "255", currency: "KES" },
  { iso: "RW", name: "Rwanda", callingCode: "250", currency: "USD" },
  { iso: "CI", name: "Côte d'Ivoire", callingCode: "225", currency: "EUR" },
  { iso: "SN", name: "Senegal", callingCode: "221", currency: "EUR" },
  { iso: "CM", name: "Cameroon", callingCode: "237", currency: "EUR" },
  { iso: "ET", name: "Ethiopia", callingCode: "251", currency: "USD" },
  { iso: "EG", name: "Egypt", callingCode: "20", currency: "USD" },
  { iso: "MA", name: "Morocco", callingCode: "212", currency: "EUR" },
  { iso: "DZ", name: "Algeria", callingCode: "213", currency: "USD" },
  { iso: "TN", name: "Tunisia", callingCode: "216", currency: "USD" },
  { iso: "US", name: "United States", callingCode: "1", currency: "USD" },
  { iso: "CA", name: "Canada", callingCode: "1", currency: "USD" },
  { iso: "GB", name: "United Kingdom", callingCode: "44", currency: "GBP" },
  { iso: "DE", name: "Germany", callingCode: "49", currency: "EUR" },
  { iso: "FR", name: "France", callingCode: "33", currency: "EUR" },
  { iso: "ES", name: "Spain", callingCode: "34", currency: "EUR" },
  { iso: "IT", name: "Italy", callingCode: "39", currency: "EUR" },
  { iso: "NL", name: "Netherlands", callingCode: "31", currency: "EUR" },
  { iso: "IE", name: "Ireland", callingCode: "353", currency: "EUR" },
  { iso: "SE", name: "Sweden", callingCode: "46", currency: "EUR" },
  { iso: "NO", name: "Norway", callingCode: "47", currency: "EUR" },
  { iso: "CH", name: "Switzerland", callingCode: "41", currency: "EUR" },
  { iso: "AE", name: "United Arab Emirates", callingCode: "971", currency: "USD" },
  { iso: "SA", name: "Saudi Arabia", callingCode: "966", currency: "USD" },
  { iso: "QA", name: "Qatar", callingCode: "974", currency: "USD" },
  { iso: "IN", name: "India", callingCode: "91", currency: "USD" },
  { iso: "CN", name: "China", callingCode: "86", currency: "USD" },
  { iso: "JP", name: "Japan", callingCode: "81", currency: "USD" },
  { iso: "AU", name: "Australia", callingCode: "61", currency: "USD" },
  { iso: "BR", name: "Brazil", callingCode: "55", currency: "USD" },
];

function isoToFlagEmoji(iso: string): string {
  return iso
    .toUpperCase()
    .replace(/./g, (ch) => String.fromCodePoint(127397 + ch.charCodeAt(0)));
}

interface CountryCallingPickerProps {
  selectedIso: string;
  onSelect: (country: CountryCallingItem) => void;
  disabled?: boolean;
}

export default function CountryCallingPicker({
  selectedIso,
  onSelect,
  disabled = false,
}: CountryCallingPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const selectedCountry = useMemo(
    () =>
      COUNTRY_CALLING_LIST.find((c) => c.iso === selectedIso) ||
      COUNTRY_CALLING_LIST[0],
    [selectedIso]
  );

  const filteredCountries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return COUNTRY_CALLING_LIST;
    return COUNTRY_CALLING_LIST.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.iso.toLowerCase().includes(q) ||
        c.callingCode.includes(q.replace(/^\+/, ""))
    );
  }, [search]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => searchInputRef.current?.focus(), 40);
    const onOutsideClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", onOutsideClick);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("mousedown", onOutsideClick);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Select country calling code"
        aria-expanded={open}
        className="flex items-center gap-1.5 border-r border-edge px-3 py-3.5 text-sm font-bold text-ink transition hover:bg-card/60 disabled:opacity-60"
      >
        <span className="text-base leading-none" aria-hidden="true">
          {isoToFlagEmoji(selectedCountry.iso)}
        </span>
        <span>+{selectedCountry.callingCode}</span>
        <ChevronDown className="h-4 w-4 text-ink-muted" />
      </button>

      {open && (
        <div className="fixed inset-x-3 top-20 z-50 mx-auto max-w-md rounded-2xl border border-edge bg-card p-3 shadow-2xl shadow-slate-950/20 dark:shadow-black/70 sm:absolute sm:inset-x-auto sm:left-0 sm:top-full sm:mt-2 sm:w-80">
          <div className="flex items-center gap-2 rounded-xl border border-edge bg-subtle px-3 py-2 focus-within:border-brand">
            <Search className="h-4 w-4 shrink-0 text-ink-muted" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search country or code..."
              className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted outline-none"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear country search"
                className="text-ink-muted hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          <ul
            role="listbox"
            className="mt-2 max-h-64 overflow-y-auto divide-y divide-edge/50"
          >
            {filteredCountries.length > 0 ? (
              filteredCountries.map((country) => {
                const isSelected = country.iso === selectedCountry.iso;
                return (
                  <li key={country.iso}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(country);
                        setOpen(false);
                        setSearch("");
                      }}
                      className={`flex w-full items-center justify-between px-2.5 py-2.5 text-left text-sm transition ${
                        isSelected
                          ? "bg-brand-light font-bold text-brand"
                          : "text-ink hover:bg-subtle"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <span className="text-base leading-none">
                          {isoToFlagEmoji(country.iso)}
                        </span>
                        <span className="truncate">{country.name}</span>
                        <span className="text-xs text-ink-muted">
                          {country.iso}
                        </span>
                      </span>
                      <span className="ml-2 shrink-0 font-bold">
                        +{country.callingCode}
                      </span>
                    </button>
                  </li>
                );
              })
            ) : (
              <li className="py-6 text-center text-xs text-ink-muted">
                No matching country found.
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
