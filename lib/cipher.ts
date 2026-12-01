import type { CipherMapping, CipherTransformResult } from "@/types/cipher";

export const LOWERCASE_LETTERS = "abcdefghijklmnopqrstuvwxyz".split("");
export const UPPERCASE_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
export const ALL_LETTERS = [...LOWERCASE_LETTERS, ...UPPERCASE_LETTERS];

export const TOTAL_LETTER_COUNT = 52;

/**
 * Curated pool of 83 distinct, single-code-point Unicode symbols.
 * Intentionally excludes whitespace, English letters (A-Z, a-z),
 * ASCII digits, standard ASCII punctuation, and color emojis so every
 * symbol is unambiguous and renders reliably across modern platforms.
 */
export const SYMBOL_POOL: readonly string[] = [
  // Greek letters (visually distinct from English ASCII letters)
  "α", "β", "γ", "δ", "ε", "ζ", "η", "θ", "λ", "μ",
  "ξ", "π", "ρ", "σ", "τ", "φ", "ψ", "ω", "Γ", "Δ",
  "Θ", "Λ", "Ξ", "Π", "Σ", "Φ", "Ψ", "Ω",
  // Mathematical and logical operators
  "∀", "∂", "∃", "∅", "∇", "∈", "∉", "∏", "∑", "√",
  "∞", "∠", "∧", "∨", "∩", "∪", "∫", "≈", "≠", "≡",
  "≤", "≥", "⊂", "⊃", "⊕", "⊗", "⊥", "⋅",
  // Geometric shapes, arrows, and technical symbols
  "←", "↑", "→", "↓", "↔", "↕", "⇒", "⇔", "◆", "◇",
  "○", "●", "◎", "★", "☆", "✦", "✧", "❖", "◈", "▲",
  "△", "▼", "▽", "⌘", "⌖", "⌬", "⍟",
];

/**
 * Returns the deterministic default 52-symbol mapping.
 */
export function createDefaultMapping(): CipherMapping {
  const mapping: CipherMapping = {};
  ALL_LETTERS.forEach((letter, index) => {
    mapping[letter] = SYMBOL_POOL[index];
  });
  return mapping;
}

/**
 * Generates a cryptographically shuffled 52-symbol mapping using
 * Fisher-Yates shuffle over the curated symbol pool.
 */
export function generateRandomMapping(): CipherMapping {
  const pool = [...SYMBOL_POOL];

  for (let i = pool.length - 1; i > 0; i--) {
    const j = getSecureRandomInt(i + 1);
    const temp = pool[i];
    pool[i] = pool[j];
    pool[j] = temp;
  }

  const mapping: CipherMapping = {};
  ALL_LETTERS.forEach((letter, index) => {
    mapping[letter] = pool[index];
  });
  return mapping;
}

function getSecureRandomInt(maxExclusive: number): number {
  if (typeof globalThis.crypto !== "undefined" && typeof globalThis.crypto.getRandomValues === "function") {
    const array = new Uint32Array(1);
    const limit = Math.floor(0xffffffff / maxExclusive) * maxExclusive;
    let value = 0;
    do {
      globalThis.crypto.getRandomValues(array);
      value = array[0];
    } while (value >= limit);
    return value % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

/**
 * Splits a string into an array of Unicode code points (not UTF-16 code units).
 * This ensures multi-byte symbols and emojis like 🚀 or 𐍈 are treated as single characters.
 */
export function toCodePoints(text: string): string[] {
  return Array.from(text);
}

/**
 * Builds the inverse map (symbol -> English letter) from a validated mapping.
 */
export function buildReverseMapping(mapping: CipherMapping): Map<string, string> {
  const reverse = new Map<string, string>();
  for (const letter of ALL_LETTERS) {
    const symbol = mapping[letter];
    if (symbol) {
      reverse.set(symbol, letter);
    }
  }
  return reverse;
}

const ASCII_ENGLISH_LETTER_REGEX = /^[A-Za-z]$/;
const WHITESPACE_REGEX = /^\s$/u;
const DIGIT_REGEX = /^[0-9]$/;
const PUNCTUATION_REGEX = /^\p{P}$/u;
const EMOJI_CODE_POINT_REGEX =
  /^(?:\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]|[\u{1F3FB}-\u{1F3FF}]|\u200D|\uFE0E|\uFE0F|\u20E3)$/u;

function isPreservedOnDecode(codePoint: string): boolean {
  if (WHITESPACE_REGEX.test(codePoint)) return true;
  if (DIGIT_REGEX.test(codePoint)) return true;
  if (PUNCTUATION_REGEX.test(codePoint)) return true;
  if (EMOJI_CODE_POINT_REGEX.test(codePoint)) return true;
  return false;
}

/**
 * Encodes a plaintext message using the custom 52-letter alphabet mapping.
 * Iterates by Unicode code points so surrogate pairs and emojis remain intact.
 */
export function encodeMessage(
  plaintext: string,
  mapping: CipherMapping
): CipherTransformResult {
  if (typeof plaintext !== "string") {
    return {
      ok: false,
      output: "",
      error: "Message must be a text string.",
      stats: { totalCodePoints: 0, substitutedCount: 0, preservedCount: 0 },
    };
  }

  for (const letter of ALL_LETTERS) {
    if (!mapping[letter] || toCodePoints(mapping[letter]).length !== 1) {
      return {
        ok: false,
        output: "",
        error: `Invalid cipher configuration: missing or invalid mapping for "${letter}".`,
        stats: { totalCodePoints: 0, substitutedCount: 0, preservedCount: 0 },
      };
    }
  }

  const codePoints = toCodePoints(plaintext);
  const out: string[] = [];
  let substitutedCount = 0;
  let preservedCount = 0;

  for (const cp of codePoints) {
    if (ASCII_ENGLISH_LETTER_REGEX.test(cp)) {
      out.push(mapping[cp]);
      substitutedCount++;
    } else {
      out.push(cp);
      preservedCount++;
    }
  }

  return {
    ok: true,
    output: out.join(""),
    stats: {
      totalCodePoints: codePoints.length,
      substitutedCount,
      preservedCount,
    },
  };
}

/**
 * Decodes an encrypted message back into its original readable text.
 * Detects unknown cipher symbols or unencoded English letters instead of
 * silently corrupting the message.
 */
export function decodeMessage(
  ciphertext: string,
  mapping: CipherMapping
): CipherTransformResult {
  if (typeof ciphertext !== "string") {
    return {
      ok: false,
      output: "",
      error: "Encrypted message must be a text string.",
      stats: { totalCodePoints: 0, substitutedCount: 0, preservedCount: 0 },
    };
  }

  const reverse = buildReverseMapping(mapping);
  if (reverse.size !== TOTAL_LETTER_COUNT) {
    return {
      ok: false,
      output: "",
      error: "Invalid cipher configuration: all 52 unique letter mappings are required.",
      stats: { totalCodePoints: 0, substitutedCount: 0, preservedCount: 0 },
    };
  }

  const codePoints = toCodePoints(ciphertext);
  const out: string[] = [];
  const unknownSymbols: Array<{ symbol: string; index: number }> = [];
  let substitutedCount = 0;
  let preservedCount = 0;

  for (let i = 0; i < codePoints.length; i++) {
    const cp = codePoints[i];
    const originalLetter = reverse.get(cp);

    if (originalLetter !== undefined) {
      out.push(originalLetter);
      substitutedCount++;
      continue;
    }

    if (isPreservedOnDecode(cp)) {
      out.push(cp);
      preservedCount++;
      continue;
    }

    unknownSymbols.push({ symbol: cp, index: i });
  }

  if (unknownSymbols.length > 0) {
    const uniquePreview = Array.from(new Set(unknownSymbols.map((u) => u.symbol)))
      .slice(0, 6)
      .map((s) => `"${s}"`)
      .join(", ");

    const hasPlainEnglish = unknownSymbols.some((u) =>
      ASCII_ENGLISH_LETTER_REGEX.test(u.symbol)
    );

    const hint = hasPlainEnglish
      ? "Unencoded English letters were found. Make sure you pasted the encoded message rather than plain text."
      : "Make sure this message was encoded with this exact CipherLink alphabet.";

    return {
      ok: false,
      output: "",
      unknownSymbols,
      error: `Found ${unknownSymbols.length} unrecognized symbol${
        unknownSymbols.length === 1 ? "" : "s"
      } (${uniquePreview}). ${hint}`,
      stats: {
        totalCodePoints: codePoints.length,
        substitutedCount,
        preservedCount,
      },
    };
  }

  return {
    ok: true,
    output: out.join(""),
    stats: {
      totalCodePoints: codePoints.length,
      substitutedCount,
      preservedCount,
    },
  };
}
