const VERIFIED_PHONE_STORAGE_KEY = "coda_verified_phone";

export function normalizePhoneForGuard(phone: string): string {
  return phone.replace(/[^\d+]/g, "").trim();
}

export function setVerifiedPhoneInSession(phone: string): void {
  if (typeof window === "undefined") return;
  const normalized = normalizePhoneForGuard(phone);
  if (normalized) {
    window.sessionStorage.setItem(VERIFIED_PHONE_STORAGE_KEY, normalized);
  }
}

export function clearVerifiedPhoneFromSession(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(VERIFIED_PHONE_STORAGE_KEY);
}

export function isPhoneVerifiedInSession(candidatePhone: string): boolean {
  if (typeof window === "undefined") return false;
  const normalizedCandidate = normalizePhoneForGuard(candidatePhone);
  if (!normalizedCandidate) return false;
  const storedPhone = normalizePhoneForGuard(
    window.sessionStorage.getItem(VERIFIED_PHONE_STORAGE_KEY) || ""
  );
  return Boolean(storedPhone && storedPhone === normalizedCandidate);
}
