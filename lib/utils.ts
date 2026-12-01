import type { CipherMapping } from "@/types/cipher";

export const LOCAL_STORAGE_CIPHER_KEY = "cipherlink:active-cipher:v1";

export interface LocalActiveCipher {
  name: string;
  mapping: CipherMapping;
  expiresInDays: number | null;
  lastPublicId?: string;
  lastShareUrl?: string;
  updatedAt: string;
}

/**
 * Triggers a client-side plain text (.txt) file download.
 */
export function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

/**
 * Formats an ISO date string into a readable local date/time string.
 */
export function formatDateTime(iso: string | null): string {
  if (!iso) return "Never";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Invalid date";
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Safely extracts an ID if the user pasted a full sharing URL like
 * https://example.com/decode/abc123 or just abc123.
 */
export function extractPublicIdFromInput(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";
  try {
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      const url = new URL(trimmed);
      const segments = url.pathname.split("/").filter(Boolean);
      return segments[segments.length - 1] ?? "";
    }
  } catch {
    // Fall back to path splitting below
  }
  const parts = trimmed.split("/").filter(Boolean);
  return parts[parts.length - 1] ?? trimmed;
}
