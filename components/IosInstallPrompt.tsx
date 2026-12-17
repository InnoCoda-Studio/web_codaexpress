"use client";

import React, { useEffect, useState } from "react";
import { Share, PlusSquare, X } from "lucide-react";

const DISMISS_KEY = "codaexpress_ios_install_dismissed_v1";

export default function IosInstallPrompt() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const alreadyDismissed = window.localStorage.getItem(DISMISS_KEY) === "1";
    if (alreadyDismissed) return;

    const ua = window.navigator.userAgent || "";
    const isIosDevice =
      /iPhone|iPad|iPod/i.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);

    if (isIosDevice && !isStandalone) {
      const timer = window.setTimeout(() => setVisible(true), 1800);
      return () => window.clearTimeout(timer);
    }
  }, []);

  const handleDismiss = () => {
    setVisible(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-md animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="relative flex items-start gap-3.5 rounded-2xl border border-white/15 bg-[#111625]/95 p-4 shadow-2xl shadow-black/80 backdrop-blur-xl">
        {/* App Icon Badge */}
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#FF2B6D]/40 bg-gradient-to-br from-[#23102E] to-[#0B0F17] shadow-inner">
          <svg viewBox="0 0 36 36" className="h-7 w-7" fill="none">
            <path
              d="M25.5 23.2A10 10 0 1 1 25.5 12.8"
              stroke="#FF2B6D"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <path
              d="M16 20L27 9M27 9H20.5M27 9V15.5"
              stroke="#FFFFFF"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <div className="flex-1 pr-5">
          <p className="text-sm font-bold text-white">Install CodaExpress App</p>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-300">
            <span>1. Tap the</span>
            <span className="inline-flex items-center gap-1 rounded bg-white/10 px-1.5 py-0.5 font-semibold text-sky-400">
              <Share className="h-3.5 w-3.5" /> Share
            </span>
            <span>icon in Safari</span>
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-300">
            <span>2. Scroll down & tap</span>
            <span className="inline-flex items-center gap-1 rounded bg-white/10 px-1.5 py-0.5 font-semibold text-white">
              <PlusSquare className="h-3.5 w-3.5 text-[#FF2B6D]" /> Add to Home Screen
            </span>
          </p>
        </div>

        <button
          onClick={handleDismiss}
          aria-label="Dismiss install prompt"
          className="absolute right-3 top-3 rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
