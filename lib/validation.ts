import { ALL_LETTERS, TOTAL_LETTER_COUNT, toCodePoints } from "@/lib/cipher";
import type { CipherMapping, MappingValidationResult } from "@/types/cipher";

const WHITESPACE_REGEX = /\s/u;
const ENGLISH_LETTER_REGEX = /^[A-Za-z]$/;
const CONTROL_OR_FORMAT_REGEX = /^[\p{Cc}\p{Cf}\p{Cs}]$/u;
const DIGIT_OR_PUNCTUATION_WARNING_REGEX = /^[0-9\p{P}]$/u;

export const MAX_CIPHER_NAME_LENGTH = 80;
export const DEFAULT_EXPIRY_DAYS = 30;
export const MAX_EXPIRY_DAYS = 365;
export const PUBLIC_ID_REGEX = /^[A-Za-z0-9_-]{10,64}$/;

/**
 * Validates a single custom mapping symbol.
 * Must be exactly one Unicode code point, excluding whitespace, English letters,
 * and invisible control/format characters.
 */
export function validateSymbol(symbol: unknown): {
  valid: boolean;
  error?: string;
  warning?: string;
} {
  if (typeof symbol !== "string") {
    return { valid: false, error: "Symbol must be a string." };
  }

  if (symbol.length === 0) {
    return { valid: false, error: "Mapping cannot be empty." };
  }

  const codePoints = toCodePoints(symbol);
  if (codePoints.length !== 1) {
    return {
      valid: false,
      error: "Symbol must be exactly one Unicode character (code point).",
    };
  }

  const cp = codePoints[0];

  if (WHITESPACE_REGEX.test(cp)) {
    return { valid: false, error: "Whitespace cannot be used as a cipher symbol." };
  }

  if (ENGLISH_LETTER_REGEX.test(cp)) {
    return {
      valid: false,
      error: "English letters (A-Z, a-z) cannot be used as cipher symbols.",
    };
  }

  if (CONTROL_OR_FORMAT_REGEX.test(cp)) {
    return {
      valid: false,
      error: "Invisible control or formatting characters are not allowed.",
    };
  }

  if (DIGIT_OR_PUNCTUATION_WARNING_REGEX.test(cp)) {
    return {
      valid: true,
      warning: `Symbol "${cp}" is a digit or punctuation mark. Because numbers and punctuation are preserved when unmapped, using it can make messages harder to read.`,
    };
  }

  return { valid: true };
}

/**
 * Validates an entire 52-letter cipher mapping object.
 * Used by both the frontend editor and backend API endpoints.
 */
export function validateCipherMapping(rawMapping: unknown): MappingValidationResult {
  const errors: string[] = [];
  const letterErrors: Record<string, string> = {};
  const duplicateSymbols: string[] = [];
  const warnings: string[] = [];

  if (!rawMapping || typeof rawMapping !== "object" || Array.isArray(rawMapping)) {
    return {
      valid: false,
      errors: ["Cipher mapping must be an object containing all 52 English letters."],
      letterErrors,
      duplicateSymbols,
      warnings,
    };
  }

  const record = rawMapping as Record<string, unknown>;
  const allowedKeys = new Set(ALL_LETTERS);

  const extraKeys = Object.keys(record).filter((k) => !allowedKeys.has(k));
  if (extraKeys.length > 0) {
    errors.push(
      `Unexpected mapping keys provided: ${extraKeys.slice(0, 5).join(", ")}.`
    );
  }

  const symbolOwners = new Map<string, string[]>();

  for (const letter of ALL_LETTERS) {
    const value = record[letter];
    const check = validateSymbol(value);

    if (!check.valid) {
      const msg = check.error ?? "Invalid symbol.";
      letterErrors[letter] = msg;
      continue;
    }

    if (check.warning) {
      warnings.push(`Letter "${letter}": ${check.warning}`);
    }

    const sym = value as string;
    const owners = symbolOwners.get(sym) ?? [];
    owners.push(letter);
    symbolOwners.set(sym, owners);
  }

  for (const [sym, owners] of symbolOwners.entries()) {
    if (owners.length > 1) {
      duplicateSymbols.push(sym);
      const conflictList = owners.join(", ");
      for (const letter of owners) {
        letterErrors[letter] = `Duplicate symbol "${sym}" (also assigned to ${conflictList}).`;
      }
    }
  }

  if (duplicateSymbols.length > 0) {
    errors.push(
      `Duplicate symbols detected (${duplicateSymbols
        .slice(0, 5)
        .map((s) => `"${s}"`)
        .join(", ")}). Every letter must have a unique symbol.`
    );
  }

  const invalidLetterCount = Object.keys(letterErrors).length;
  if (invalidLetterCount > 0 && duplicateSymbols.length === 0) {
    errors.push(
      `${invalidLetterCount} letter mapping${
        invalidLetterCount === 1 ? " is" : "s are"
      } missing or invalid.`
    );
  }

  if (
    errors.length === 0 &&
    Object.keys(letterErrors).length === 0 &&
    symbolOwners.size !== TOTAL_LETTER_COUNT
  ) {
    errors.push("All 52 English letters must have unique mappings.");
  }

  return {
    valid: errors.length === 0 && Object.keys(letterErrors).length === 0,
    errors,
    letterErrors,
    duplicateSymbols,
    warnings,
  };
}

/**
 * Sanitizes and extracts a clean CipherMapping containing strictly the 52 keys.
 */
export function normalizeCipherMapping(rawMapping: Record<string, string>): CipherMapping {
  const normalized: CipherMapping = {};
  for (const letter of ALL_LETTERS) {
    normalized[letter] = rawMapping[letter];
  }
  return normalized;
}

/**
 * Validates and normalizes cipher creation payload on the server.
 */
export function validateCreateCipherPayload(body: unknown):
  | {
      ok: true;
      data: {
        name: string;
        mapping: CipherMapping;
        expiresAt: Date | null;
      };
    }
  | { ok: false; error: string; details?: Record<string, string> } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const payload = body as Record<string, unknown>;

  let name = "Custom Cipher";
  if (payload.name !== undefined) {
    if (typeof payload.name !== "string") {
      return { ok: false, error: "Cipher name must be a string." };
    }
    const trimmed = payload.name.trim();
    if (trimmed.length > MAX_CIPHER_NAME_LENGTH) {
      return {
        ok: false,
        error: `Cipher name cannot exceed ${MAX_CIPHER_NAME_LENGTH} characters.`,
      };
    }
    if (trimmed.length > 0) {
      name = trimmed;
    }
  }

  let expiresAt: Date | null = new Date(
    Date.now() + DEFAULT_EXPIRY_DAYS * 24 * 60 * 60 * 1000
  );

  if (payload.expiresInDays !== undefined) {
    if (payload.expiresInDays === null) {
      expiresAt = null;
    } else if (
      typeof payload.expiresInDays !== "number" ||
      !Number.isFinite(payload.expiresInDays) ||
      !Number.isInteger(payload.expiresInDays) ||
      payload.expiresInDays < 1 ||
      payload.expiresInDays > MAX_EXPIRY_DAYS
    ) {
      return {
        ok: false,
        error: `Expiry duration must be null (never expires) or a whole number between 1 and ${MAX_EXPIRY_DAYS} days.`,
      };
    } else {
      expiresAt = new Date(
        Date.now() + payload.expiresInDays * 24 * 60 * 60 * 1000
      );
    }
  }

  const mappingCheck = validateCipherMapping(payload.mapping);
  if (!mappingCheck.valid) {
    return {
      ok: false,
      error: mappingCheck.errors[0] ?? "Invalid cipher alphabet mapping.",
      details: mappingCheck.letterErrors,
    };
  }

  return {
    ok: true,
    data: {
      name,
      mapping: normalizeCipherMapping(payload.mapping as Record<string, string>),
      expiresAt,
    },
  };
}
