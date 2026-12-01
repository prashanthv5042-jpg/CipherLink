"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Copy,
  Eye,
  Info,
  RotateCcw,
  Shuffle,
  Sparkles,
} from "lucide-react";
import {
  ALL_LETTERS,
  LOWERCASE_LETTERS,
  UPPERCASE_LETTERS,
  createDefaultMapping,
  generateRandomMapping,
  toCodePoints,
} from "@/lib/cipher";
import { validateCipherMapping } from "@/lib/validation";
import { LOCAL_STORAGE_CIPHER_KEY, type LocalActiveCipher } from "@/lib/utils";
import { useToast } from "@/components/Toast";
import { ShareLink } from "@/components/ShareLink";
import type { CipherMapping, CreatedCipherResponse } from "@/types/cipher";

const EXPIRY_OPTIONS: Array<{ label: string; value: number | null }> = [
  { label: "24 hours (1 day)", value: 1 },
  { label: "7 days", value: 7 },
  { label: "30 days (Recommended)", value: 30 },
  { label: "90 days", value: 90 },
  { label: "Never expires", value: null },
];

export function AlphabetEditor() {
  const { showToast } = useToast();

  const [cipherName, setCipherName] = useState("My Secret Alphabet");
  const [mapping, setMapping] = useState<CipherMapping>(() => createDefaultMapping());
  const [expiresInDays, setExpiresInDays] = useState<number | null>(30);
  const [hydrated, setHydrated] = useState(false);

  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  const [shareResult, setShareResult] = useState<CreatedCipherResponse | null>(null);

  // Restore saved local draft on mount
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LOCAL_STORAGE_CIPHER_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<LocalActiveCipher>;
        if (parsed.mapping && validateCipherMapping(parsed.mapping).valid) {
          setMapping(parsed.mapping);
        }
        if (typeof parsed.name === "string" && parsed.name.trim()) {
          setCipherName(parsed.name);
        }
        if (parsed.expiresInDays === null || typeof parsed.expiresInDays === "number") {
          setExpiresInDays(parsed.expiresInDays);
        }
      }
    } catch {
      // Ignore invalid local storage state
    } finally {
      setHydrated(true);
    }
  }, []);

  const validation = useMemo(() => validateCipherMapping(mapping), [mapping]);

  // Persist valid or in-progress configuration for seamless navigation to /encode
  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: LocalActiveCipher = {
        name: cipherName.trim() || "Custom Cipher",
        mapping,
        expiresInDays,
        lastPublicId: shareResult?.publicId,
        lastShareUrl: shareResult?.shareUrl,
        updatedAt: new Date().toISOString(),
      };
      window.localStorage.setItem(LOCAL_STORAGE_CIPHER_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [cipherName, mapping, expiresInDays, shareResult, hydrated]);

  const handleLetterChange = (letter: string, rawValue: string) => {
    // Allow clearing or typing a single Unicode code point; preserve exact input for validation feedback
    const codePoints = toCodePoints(rawValue);
    const nextValue = codePoints.length > 1 ? codePoints[codePoints.length - 1] : rawValue;
    setMapping((prev) => ({ ...prev, [letter]: nextValue }));
    setShareResult(null);
  };

  const handleRandomize = () => {
    setMapping(generateRandomMapping());
    setShareResult(null);
    showToast({
      title: "Random alphabet generated",
      description: "All 52 letters were assigned unique Unicode symbols.",
      variant: "success",
    });
  };

  const handleReset = () => {
    setMapping(createDefaultMapping());
    setShareResult(null);
    showToast({
      title: "Reset to default symbols",
      description: "Restored the default 52-symbol mapping.",
      variant: "info",
    });
  };

  const handleCopyConfig = async () => {
    if (!validation.valid) {
      showToast({
        title: "Fix validation errors first",
        description: "All 52 mappings must be unique and valid before copying.",
        variant: "error",
      });
      return;
    }

    const exportData = {
      name: cipherName.trim() || "Custom Cipher",
      totalLetters: 52,
      mapping,
    };

    try {
      await navigator.clipboard.writeText(JSON.stringify(exportData, null, 2));
      showToast({
        title: "Configuration copied",
        description: "Copied the 52-letter JSON mapping to your clipboard.",
        variant: "success",
      });
    } catch {
      showToast({
        title: "Clipboard unavailable",
        description: "Unable to access clipboard in this browser context.",
        variant: "error",
      });
    }
  };

  const handleGenerateShareLink = async () => {
    if (!validation.valid) {
      showToast({
        title: "Invalid alphabet mapping",
        description: validation.errors[0] || "Fix validation errors before sharing.",
        variant: "error",
      });
      return;
    }

    setIsGeneratingLink(true);
    try {
      const response = await fetch("/api/ciphers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cipherName.trim() || "Custom Cipher",
          mapping,
          expiresInDays,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to generate sharing link.");
      }

      setShareResult(data as CreatedCipherResponse);
      showToast({
        title: "Sharing link created!",
        description: "Your cipher configuration is saved and ready to share.",
        variant: "success",
      });
    } catch (error) {
      showToast({
        title: "Could not create sharing link",
        description: error instanceof Error ? error.message : "Unexpected server error.",
        variant: "error",
      });
    } finally {
      setIsGeneratingLink(false);
    }
  };

  const uniqueCount = useMemo(() => {
    const set = new Set<string>();
    for (const letter of ALL_LETTERS) {
      const val = mapping[letter];
      if (val && !validation.letterErrors[letter]) {
        set.add(val);
      }
    }
    return set.size;
  }, [mapping, validation.letterErrors]);

  return (
    <div className="space-y-8">
      {/* Top configuration controls */}
      <section className="glass-panel p-6">
        <div className="grid gap-5 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-5">
            <label
              htmlFor="cipher-name-input"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
            >
              Cipher Name
            </label>
            <input
              id="cipher-name-input"
              type="text"
              maxLength={80}
              value={cipherName}
              onChange={(e) => {
                setCipherName(e.target.value);
                setShareResult(null);
              }}
              placeholder="e.g. Midnight Protocol"
              className="mt-2 w-full rounded-xl border border-white/15 bg-navy-950/80 px-4 py-2.5 text-sm text-white placeholder-slate-500 transition focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/30"
            />
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="cipher-expiry-select"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
            >
              Link Expiration
            </label>
            <select
              id="cipher-expiry-select"
              value={expiresInDays === null ? "never" : String(expiresInDays)}
              onChange={(e) => {
                const v = e.target.value;
                setExpiresInDays(v === "never" ? null : Number(v));
                setShareResult(null);
              }}
              className="mt-2 w-full rounded-xl border border-white/15 bg-navy-950/80 px-3.5 py-2.5 text-sm text-white transition focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/30"
            >
              {EXPIRY_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.value === null ? "never" : String(opt.value)}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-2.5 lg:col-span-4 lg:justify-end">
            <button
              type="button"
              onClick={handleRandomize}
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-500/15 px-4 py-2.5 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
            >
              <Shuffle className="h-4 w-4" />
              <span>Randomize</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={handleCopyConfig}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10"
            >
              <Copy className="h-4 w-4" />
              <span>Copy JSON</span>
            </button>
          </div>
        </div>

        {/* Status & Unicode notice */}
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <div
            className={`flex items-start gap-3 rounded-xl border p-3.5 text-xs ${
              validation.valid
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                : "border-rose-500/35 bg-rose-500/10 text-rose-200"
            }`}
          >
            {validation.valid ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            )}
            <div>
              <p className="font-semibold">
                {validation.valid
                  ? `All 52 letter mappings are valid and unique (${uniqueCount}/52).`
                  : "Validation errors found"}
              </p>
              {!validation.valid && (
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-rose-200/90">
                  {validation.errors.map((err) => (
                    <li key={err}>{err}</li>
                  ))}
                </ul>
              )}
              {validation.warnings.length > 0 && (
                <p className="mt-1 text-amber-300">
                  Note: {validation.warnings[0]}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-blue-400/20 bg-blue-500/10 p-3.5 text-xs text-slate-300">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
            <div>
              <p className="font-semibold text-cyan-200">Unicode Symbol Rules</p>
              <p className="mt-0.5 leading-relaxed">
                Each symbol must be <strong>1 Unicode code point</strong>, excluding whitespace and
                English letters (A–Z, a–z). Note that some exotic Unicode symbols may look slightly
                different across operating systems or fonts.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 52-letter Mapping Grid */}
      <div className="grid gap-6 xl:grid-cols-2">
        <LetterGridSection
          title="Lowercase Letters (a – z)"
          subtitle="26 lowercase mappings"
          letters={LOWERCASE_LETTERS}
          mapping={mapping}
          letterErrors={validation.letterErrors}
          onChange={handleLetterChange}
        />
        <LetterGridSection
          title="Uppercase Letters (A – Z)"
          subtitle="26 uppercase mappings"
          letters={UPPERCASE_LETTERS}
          mapping={mapping}
          letterErrors={validation.letterErrors}
          onChange={handleLetterChange}
        />
      </div>

      {/* Completed Alphabet Preview */}
      <section aria-labelledby="alphabet-preview-heading" className="glass-panel p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-cyan-400" />
            <h2 id="alphabet-preview-heading" className="text-lg font-semibold text-white">
              Completed Alphabet Preview
            </h2>
          </div>

          <Link
            href="/encode"
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              validation.valid
                ? "border border-cyan-400/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25"
                : "pointer-events-none border border-white/10 bg-white/5 text-slate-500"
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>Encode a Message with This Alphabet</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-9 lg:grid-cols-[repeat(13,minmax(0,1fr))]">
          {ALL_LETTERS.map((letter) => {
            const sym = mapping[letter];
            const hasError = Boolean(validation.letterErrors[letter]);
            return (
              <div
                key={letter}
                className={`flex flex-col items-center justify-center rounded-xl border px-2 py-2 text-center ${
                  hasError
                    ? "border-rose-500/50 bg-rose-500/10"
                    : "border-white/10 bg-navy-950/60"
                }`}
              >
                <span className="font-mono text-[11px] font-semibold text-slate-400">
                  {letter}
                </span>
                <span className="mt-0.5 font-mono text-base text-cyan-300">
                  {sym || "—"}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Shareable Link Generator */}
      <ShareLink
        shareResult={shareResult}
        isGenerating={isGeneratingLink}
        canGenerate={validation.valid}
        onGenerate={handleGenerateShareLink}
        onRevoked={() => {
          setShareResult(null);
        }}
      />
    </div>
  );
}

function LetterGridSection({
  title,
  subtitle,
  letters,
  mapping,
  letterErrors,
  onChange,
}: {
  title: string;
  subtitle: string;
  letters: string[];
  mapping: CipherMapping;
  letterErrors: Record<string, string>;
  onChange: (letter: string, value: string) => void;
}) {
  return (
    <section className="glass-panel p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-white">{title}</h2>
          <p className="text-xs text-slate-400">{subtitle}</p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-300">
          {letters.length} keys
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 md:grid-cols-6 xl:grid-cols-5">
        {letters.map((letter) => {
          const error = letterErrors[letter];
          const inputId = `letter-map-${letter === letter.toUpperCase() ? `upper-${letter}` : `lower-${letter}`}`;
          return (
            <div
              key={letter}
              title={error || `Mapping for "${letter}"`}
              className={`rounded-xl border p-2 transition ${
                error
                  ? "border-rose-500/60 bg-rose-500/10"
                  : "border-white/10 bg-navy-950/70 focus-within:border-cyan-400/60"
              }`}
            >
              <label
                htmlFor={inputId}
                className="flex items-center justify-between text-xs font-semibold text-slate-400"
              >
                <span className="font-mono text-slate-200">{letter}</span>
                <span className="text-[10px] text-slate-500">→</span>
              </label>
              <input
                id={inputId}
                type="text"
                value={mapping[letter] ?? ""}
                onChange={(e) => onChange(letter, e.target.value)}
                aria-invalid={Boolean(error)}
                aria-label={`Symbol for letter ${letter}`}
                className="mt-1 w-full rounded-lg border border-white/10 bg-navy-900/90 px-2 py-1.5 text-center font-mono text-base text-cyan-300 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}
