import { describe, expect, it } from "vitest";
import {
  ALL_LETTERS,
  createDefaultMapping,
  decodeMessage,
  encodeMessage,
  generateRandomMapping,
} from "@/lib/cipher";
import { validateCipherMapping, validateSymbol } from "@/lib/validation";

describe("CipherLink Alphabet & Validation", () => {
  it("generates a random mapping with all 52 unique valid symbols", () => {
    const mapping = generateRandomMapping();
    const validation = validateCipherMapping(mapping);

    expect(validation.valid).toBe(true);
    expect(validation.errors).toHaveLength(0);
    expect(Object.keys(mapping)).toHaveLength(52);

    const uniqueSymbols = new Set(Object.values(mapping));
    expect(uniqueSymbols.size).toBe(52);
  });

  it("rejects duplicate symbols in a mapping", () => {
    const mapping = createDefaultMapping();
    mapping.b = mapping.a;

    const validation = validateCipherMapping(mapping);
    expect(validation.valid).toBe(false);
    expect(validation.duplicateSymbols).toContain(mapping.a);
    expect(validation.letterErrors.a).toBeDefined();
    expect(validation.letterErrors.b).toBeDefined();
  });

  it("rejects empty, whitespace, English letter, and multi-code-point symbols", () => {
    expect(validateSymbol("").valid).toBe(false);
    expect(validateSymbol(" ").valid).toBe(false);
    expect(validateSymbol("\n").valid).toBe(false);
    expect(validateSymbol("A").valid).toBe(false);
    expect(validateSymbol("z").valid).toBe(false);
    expect(validateSymbol("αβ").valid).toBe(false);
    // Single astral Unicode code point (rocket emoji) is 1 code point and valid
    expect(validateSymbol("🚀").valid).toBe(true);
    // Single BMP Unicode symbol is valid
    expect(validateSymbol("❖").valid).toBe(true);
  });

  it("rejects mappings missing any of the 52 letters", () => {
    const mapping = createDefaultMapping();
    delete mapping.Z;

    const validation = validateCipherMapping(mapping);
    expect(validation.valid).toBe(false);
    expect(validation.letterErrors.Z).toBeDefined();
  });
});

describe("CipherLink Encoding & Decoding", () => {
  const mapping = generateRandomMapping();

  it("encodes and decodes a lowercase message", () => {
    const original = "hello cipherlink world";
    const encoded = encodeMessage(original, mapping);
    expect(encoded.ok).toBe(true);
    expect(encoded.output).not.toBe(original);

    const decoded = decodeMessage(encoded.output, mapping);
    expect(decoded.ok).toBe(true);
    expect(decoded.output).toBe(original);
  });

  it("encodes and decodes an uppercase message", () => {
    const original = "TOP SECRET PROTOCOL";
    const encoded = encodeMessage(original, mapping);
    expect(encoded.ok).toBe(true);
    expect(encoded.output).not.toBe(original);

    const decoded = decodeMessage(encoded.output, mapping);
    expect(decoded.ok).toBe(true);
    expect(decoded.output).toBe(original);
  });

  it("encodes and decodes mixed-case text preserving exact casing", () => {
    const original = "CipherLink MixEd CaSe TeSt";
    const encoded = encodeMessage(original, mapping);
    expect(encoded.ok).toBe(true);

    const decoded = decodeMessage(encoded.output, mapping);
    expect(decoded.ok).toBe(true);
    expect(decoded.output).toBe(original);
  });

  it("preserves numbers and punctuation unchanged", () => {
    const original = "Agent 007: Meet at Pier #42, 10:30 PM! (Bring key-card.)";
    const encoded = encodeMessage(original, mapping);
    expect(encoded.ok).toBe(true);
    expect(encoded.output).toContain("007");
    expect(encoded.output).toContain("42");
    expect(encoded.output).toContain("10:30");
    expect(encoded.output).toContain("! (");

    const decoded = decodeMessage(encoded.output, mapping);
    expect(decoded.ok).toBe(true);
    expect(decoded.output).toBe(original);
  });

  it("preserves emojis, newlines, and spaces using Unicode code points", () => {
    const original = "Launch 🚀 at dawn ✨\nStay safe! 🔐🔥";
    const encoded = encodeMessage(original, mapping);
    expect(encoded.ok).toBe(true);
    expect(encoded.output).toContain("🚀");
    expect(encoded.output).toContain("✨");
    expect(encoded.output).toContain("🔐🔥");
    expect(encoded.output).toContain("\n");

    const decoded = decodeMessage(encoded.output, mapping);
    expect(decoded.ok).toBe(true);
    expect(decoded.output).toBe(original);
  });

  it("handles single astral Unicode symbols inside custom mappings cleanly", () => {
    const customMapping = createDefaultMapping();
    customMapping.a = "𐍈"; // Gothic letter hwair (astral plane U+10348, UTF-16 length 2)
    customMapping.Z = "🪐"; // Ringed planet (astral plane U+1FA90, UTF-16 length 2)

    expect(validateCipherMapping(customMapping).valid).toBe(true);

    const original = "aZa 123 🚀";
    const encoded = encodeMessage(original, customMapping);
    expect(encoded.ok).toBe(true);
    expect(encoded.output).toBe("𐍈🪐𐍈 123 🚀");

    const decoded = decodeMessage(encoded.output, customMapping);
    expect(decoded.ok).toBe(true);
    expect(decoded.output).toBe(original);
  });

  it("detects unencoded English letters and unknown cipher symbols during decode", () => {
    const plainAttempt = decodeMessage("Hello plain text", mapping);
    expect(plainAttempt.ok).toBe(false);
    expect(plainAttempt.error).toContain("unrecognized symbol");
    expect(plainAttempt.unknownSymbols?.length).toBeGreaterThan(0);

    // Encode with a different custom symbol not present in `mapping`
    const otherSymbolNotInMapping = "⏣";
    expect(Object.values(mapping)).not.toContain(otherSymbolNotInMapping);
    const wrongCipherAttempt = decodeMessage(otherSymbolNotInMapping, mapping);
    expect(wrongCipherAttempt.ok).toBe(false);
    expect(wrongCipherAttempt.unknownSymbols?.[0].symbol).toBe("⏣");
  });

  it("handles all 52 letters round-trip without collisions", () => {
    const allText = ALL_LETTERS.join("");
    const encoded = encodeMessage(allText, mapping);
    expect(encoded.ok).toBe(true);
    const decoded = decodeMessage(encoded.output, mapping);
    expect(decoded.ok).toBe(true);
    expect(decoded.output).toBe(allText);
  });
});
