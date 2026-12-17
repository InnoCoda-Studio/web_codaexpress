"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Loader2,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import apiClient from "@/services/api";
import ThemeToggle from "@/components/ThemeToggle";
import {
  CurrencyCode,
  SUPPORTED_CURRENCIES,
  detectInitialCurrency,
} from "@/lib/currency";

const DRAFT_NIN_KEY = "coda_draft_nin";
const DRAFT_CARD_PREVIEW_KEY = "coda_draft_nin_card_preview";
const DRAFT_SELFIE_PREVIEW_KEY = "coda_draft_selfie_preview";

type ImageTarget = "card" | "selfie";

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

function dataUrlToFile(dataUrl: string, filename: string): File | null {
  try {
    const parts = dataUrl.split(",");
    if (parts.length < 2) return null;
    const mimeMatch = parts[0].match(/data:(.*?);base64/);
    const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
    const binary = atob(parts[1]);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new File([bytes], filename, { type: mime });
  } catch {
    return null;
  }
}

async function verifyNinWithBackend(nin: string): Promise<{
  verified: boolean;
  message?: string;
}> {
  try {
    const res = await apiClient.post("/auth/verify-nin/", {
      nin_number: nin,
    });
    if (typeof res.data?.verified === "boolean") {
      return { verified: res.data.verified, message: res.data.message };
    }
    return { verified: true };
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const data = error.response?.data as
        | { message?: string; error?: string; detail?: string; nin_number?: string[] }
        | undefined;
      return {
        verified: false,
        message:
          data?.nin_number?.[0] ||
          data?.message ||
          data?.error ||
          data?.detail ||
          "NIN verification failed. Please check your 11-digit NIN.",
      };
    }
    return {
      verified: false,
      message: "Unable to verify NIN right now. Please check your connection.",
    };
  }
}

function NinVerificationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [currency, setCurrency] = useState<CurrencyCode>("NGN");
  const [ninNumber, setNinNumber] = useState("");
  const [cardFile, setCardFile] = useState<File | null>(null);
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [cardPreviewUrl, setCardPreviewUrl] = useState("");
  const [selfiePreviewUrl, setSelfiePreviewUrl] = useState("");

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);

  // Modal & hidden file inputs for gallery vs camera capture
  const [modalTarget, setModalTarget] = useState<ImageTarget | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const activeInputTargetRef = useRef<ImageTarget>("card");

  useEffect(() => {
    const queryCurrency = searchParams.get("currency") as CurrencyCode | null;
    if (queryCurrency && queryCurrency in SUPPORTED_CURRENCIES) {
      setCurrency(queryCurrency);
      window.localStorage.setItem("coda_currency", queryCurrency);
    } else {
      setCurrency(detectInitialCurrency());
    }
  }, [searchParams]);

  // Restore saved drafts from localStorage
  useEffect(() => {
    try {
      const savedNin = window.localStorage.getItem(DRAFT_NIN_KEY);
      const savedCard = window.localStorage.getItem(DRAFT_CARD_PREVIEW_KEY);
      const savedSelfie = window.localStorage.getItem(DRAFT_SELFIE_PREVIEW_KEY);

      if (savedNin) setNinNumber(savedNin.replace(/[^0-9]/g, "").slice(0, 11));
      if (savedCard) setCardPreviewUrl(savedCard);
      if (savedSelfie) setSelfiePreviewUrl(savedSelfie);
    } catch (e) {
      console.error("Failed to restore NIN draft:", e);
    }
  }, []);

  const handleNinChange = (value: string) => {
    const cleaned = value.replace(/[^0-9]/g, "").slice(0, 11);
    setNinNumber(cleaned);
    setErrorMessage("");
    try {
      window.localStorage.setItem(DRAFT_NIN_KEY, cleaned);
    } catch {
      // Ignore storage quota issues
    }
  };

  const applySelectedFile = async (file: File, target: ImageTarget) => {
    setErrorMessage("");
    const preview = await readFileAsDataUrl(file);

    if (target === "card") {
      setCardFile(file);
      setCardPreviewUrl(preview);
      try {
        window.localStorage.setItem(DRAFT_CARD_PREVIEW_KEY, preview);
      } catch {
        // Ignore if image data URL exceeds localStorage limit
      }
    } else {
      setSelfieFile(file);
      setSelfiePreviewUrl(preview);
      try {
        window.localStorage.setItem(DRAFT_SELFIE_PREVIEW_KEY, preview);
      } catch {
        // Ignore if image data URL exceeds localStorage limit
      }
    }
  };

  const handleFileInputChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrorMessage("Please select a valid image file (JPG, PNG, or WEBP).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage("Image size must be 5MB or smaller.");
      return;
    }

    await applySelectedFile(file, activeInputTargetRef.current);
  };

  const triggerGalleryPicker = (target: ImageTarget) => {
    activeInputTargetRef.current = target;
    setModalTarget(null);
    if (galleryInputRef.current) {
      galleryInputRef.current.removeAttribute("capture");
      galleryInputRef.current.click();
    }
  };

  const triggerCameraCapture = (target: ImageTarget) => {
    activeInputTargetRef.current = target;
    setModalTarget(null);
    if (cameraInputRef.current) {
      cameraInputRef.current.setAttribute(
        "capture",
        target === "selfie" ? "user" : "environment"
      );
      cameraInputRef.current.click();
    }
  };

  const clearImage = (target: ImageTarget, e: React.MouseEvent) => {
    e.stopPropagation();
    if (target === "card") {
      setCardFile(null);
      setCardPreviewUrl("");
      window.localStorage.removeItem(DRAFT_CARD_PREVIEW_KEY);
    } else {
      setSelfieFile(null);
      setSelfiePreviewUrl("");
      window.localStorage.removeItem(DRAFT_SELFIE_PREVIEW_KEY);
    }
  };

  const handleVerifyAndContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const trimmedNin = ninNumber.trim();
    if (!trimmedNin || trimmedNin.length !== 11) {
      setErrorMessage(
        "Please enter a valid 11-digit National Identification Number (NIN)."
      );
      return;
    }

    setIsVerifying(true);

    try {
      const verification = await verifyNinWithBackend(trimmedNin);
      if (!verification.verified) {
        setErrorMessage(
          verification.message ||
            "NIN verification failed. Please check the number."
        );
        setIsVerifying(false);
        return;
      }

      const formData = new FormData();
      formData.append("nin_number", trimmedNin);

      const resolvedCardFile =
        cardFile ||
        (cardPreviewUrl
          ? dataUrlToFile(cardPreviewUrl, "nin_card.jpg")
          : null);
      if (resolvedCardFile) {
        formData.append("nin_id_card_image", resolvedCardFile);
      }

      const resolvedSelfieFile =
        selfieFile ||
        (selfiePreviewUrl
          ? dataUrlToFile(selfiePreviewUrl, "live_selfie.jpg")
          : null);
      if (resolvedSelfieFile) {
        formData.append("live_selfie", resolvedSelfieFile);
      }

      await apiClient.patch("auth/riders/onboarding/", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      window.localStorage.removeItem(DRAFT_NIN_KEY);
      window.localStorage.removeItem(DRAFT_CARD_PREVIEW_KEY);
      window.localStorage.removeItem(DRAFT_SELFIE_PREVIEW_KEY);

      setSuccessMessage("Identity verified and saved successfully.");

      const qs = new URLSearchParams();
      qs.set("currency", currency);
      qs.set("nin", trimmedNin);
      const phone = searchParams.get("phone");
      if (phone) qs.set("phone", phone);

      router.push(`/auth/signup/rider/onboarding/next?${qs.toString()}`);
    } catch (error) {
      console.error("NIN Verification / Upload Error:", error);
      if (axios.isAxiosError(error)) {
        const data = error.response?.data as
          | {
              message?: string;
              error?: string;
              detail?: string;
              nin_number?: string[];
            }
          | undefined;
        const apiMsg =
          data?.nin_number?.[0] ||
          data?.message ||
          data?.error ||
          data?.detail;
        setErrorMessage(
          String(
            apiMsg ||
              "Failed to verify or upload NIN details. Please check your connection."
          )
        );
      } else {
        setErrorMessage(
          "Failed to verify or upload NIN details. Please check your connection."
        );
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const backHref = `/auth/signup/rider/onboarding?currency=${currency}`;

  return (
    <div className="min-h-dvh bg-surface text-ink transition-colors">
      {/* Hidden File Inputs */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileInputChange}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileInputChange}
        className="hidden"
      />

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

          <h1 className="mt-4 text-2xl font-black tracking-tight text-ink sm:text-3xl">
            Identity Verification
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary sm:text-base">
            Enter your National Identification Number (NIN). Photo uploads are
            optional.
          </p>

          {errorMessage && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-status-danger/30 bg-status-danger/10 p-3 text-xs font-semibold text-status-danger">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          <form
            onSubmit={handleVerifyAndContinue}
            noValidate
            className="mt-6 space-y-6"
          >
            {/* 11-Digit NIN Number */}
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-ink-secondary">
                11-Digit NIN Number <span className="text-brand">*</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={11}
                value={ninNumber}
                onChange={(e) => handleNinChange(e.target.value)}
                placeholder="Enter your 11-digit NIN"
                className="h-13 w-full rounded-xl border border-edge bg-subtle px-4 font-mono text-base font-bold tracking-widest text-ink placeholder:font-sans placeholder:text-sm placeholder:font-medium placeholder:tracking-normal placeholder:text-ink-muted outline-none transition focus:border-brand"
              />
            </div>

            {/* NIN Card Photo (Optional) */}
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-ink-secondary">
                NIN Slip / Card Photo{" "}
                <span className="font-normal normal-case text-ink-muted">
                  (Optional)
                </span>
              </label>

              <div
                role="button"
                tabIndex={0}
                onClick={() => setModalTarget("card")}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setModalTarget("card");
                  }
                }}
                className="group relative flex h-36 w-full cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-edge bg-subtle transition hover:border-brand"
              >
                {cardPreviewUrl ? (
                  <>
                    <img
                      src={cardPreviewUrl}
                      alt="NIN card preview"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={(e) => clearImage("card", e)}
                      aria-label="Remove NIN card photo"
                      className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white transition hover:bg-black"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                ) : (
                  <div className="flex flex-col items-center px-4 text-center">
                    <FileText className="h-8 w-8 text-sky-500" />
                    <span className="mt-2 text-sm font-bold text-ink">
                      Tap to Add NIN Card
                    </span>
                    <span className="mt-0.5 text-xs text-ink-muted">
                      Take photo or choose from gallery
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Live Selfie (Optional) */}
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-ink-secondary">
                Live Selfie{" "}
                <span className="font-normal normal-case text-ink-muted">
                  (Optional)
                </span>
              </label>

              <div
                role="button"
                tabIndex={0}
                onClick={() => setModalTarget("selfie")}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setModalTarget("selfie");
                  }
                }}
                className="group relative flex h-36 w-full cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-edge bg-subtle transition hover:border-brand"
              >
                {selfiePreviewUrl ? (
                  <>
                    <img
                      src={selfiePreviewUrl}
                      alt="Live selfie preview"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={(e) => clearImage("selfie", e)}
                      aria-label="Remove live selfie"
                      className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white transition hover:bg-black"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                ) : (
                  <div className="flex flex-col items-center px-4 text-center">
                    <Camera className="h-8 w-8 text-cyan-500" />
                    <span className="mt-2 text-sm font-bold text-ink">
                      Tap to Add Selfie
                    </span>
                    <span className="mt-0.5 text-xs text-ink-muted">
                      Take photo or choose from gallery
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Verify & Continue Button */}
            <button
              type="submit"
              disabled={isVerifying}
              className="mt-6 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-brand py-4 text-sm font-extrabold text-white shadow-lg shadow-brand/25 transition hover:bg-brand-hover disabled:opacity-60"
            >
              {isVerifying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verifying NIN...</span>
                </>
              ) : (
                <>
                  <span>Verify &amp; Continue</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-7 flex items-start gap-2.5 border-t border-edge pt-5 text-xs text-ink-muted">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            <span>
              Your NIN details are used strictly for identity verification and
              rider safety compliance.
            </span>
          </div>
        </div>
      </main>

      {/* Image Source Modal */}
      {modalTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-5 backdrop-blur-xs"
          onClick={() => setModalTarget(null)}
        >
          <div
            className="w-full max-w-xs rounded-2xl border border-edge bg-card p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-black text-ink">
                  Upload {modalTarget === "card" ? "NIN Card" : "Selfie"}
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Choose your preferred image source
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalTarget(null)}
                aria-label="Close modal"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-subtle text-ink-muted transition hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => triggerCameraCapture(modalTarget)}
              className="mb-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-bold text-white shadow-sm transition hover:bg-brand-hover"
            >
              <Camera className="h-4 w-4" />
              <span>Take New Photo</span>
            </button>

            <button
              type="button"
              onClick={() => triggerGalleryPicker(modalTarget)}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-edge bg-subtle text-sm font-bold text-ink transition hover:border-brand"
            >
              <ImageIcon className="h-4 w-4 text-ink" />
              <span>Choose from Gallery</span>
            </button>

            <button
              type="button"
              onClick={() => setModalTarget(null)}
              className="mt-2 w-full py-2.5 text-center text-xs font-semibold text-ink-muted hover:text-ink"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function NinVerificationPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-surface text-sm text-ink-muted">
          Loading identity verification...
        </div>
      }
    >
      <NinVerificationContent />
    </Suspense>
  );
}
