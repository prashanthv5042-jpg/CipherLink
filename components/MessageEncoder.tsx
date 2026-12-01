"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Eraser,
  KeyRound,
  Lock,
  Settings2,
} from "lucide-react";
import {
  createDefaultMapping,
  encodeMessage,
  toCodePoints,
} from "@/lib/cipher";
import { validateCipherMapping } from "@/lib/validation";
import {
  LOCAL_STORAGE_CIPHER_KEY,
  downloadTextFile,
  type LocalActiveCipher,
} from "@/lib/utils";
import { useToast } from "@/components/Toast";
import { ShareLink } from "@/components/ShareLink";
import type { CipherMapping, CreatedCipherResponse } from "@/types/cipher";

export function MessageEncoder() {
  const { showToast } = useToast();

  const [cipherName, setCipherName] = useState("Default CipherLink Alphabet");
  const [mapping, setMapping] = useState<CipherMapping>(() => createDefaultMapping());
  const [expiresInDays, setExpiresInDays] = useState<number | null>(30);
  const [usingCustomSaved, setUsingCustomSaved] = useState(false);

  const [plaintext, setPlaintext] = useState("");
  const [encodedOutput, setEncodedOutput] = useState("");
  const [encodeError, setEncodeError] = useState<string | null>(null);
  const [lastStats, setLastStats] = useState<{
    totalCodePoints: number;
    substitutedCount: number;
    preservedCount: number;
  } | null>(null);

  const [copied, setCopied] = useState(false);
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  const [shareResult, setShareResult] = useState<CreatedCipherResponse | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LOCAL_STORAGE_CIPHER_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved) as Partial<LocalActiveCipher>;
      if (parsed.mapping && validateCipherMapping(parsed.mapping).valid) {
        setMapping(parsed.mapping);
        setCipherName(parsed.name || "Custom Cipher");
        if (parsed.expiresInDays === null || typeof parsed.expiresInDays === "number") {
          setExpiresInDays(parsed.expiresInDays);
        }
        setUsingCustomSaved(true);
      }
    } catch {
      // Ignore malformed local draft
    }
  }, []);

  const mappingValidation = useMemo(() => validateCipherMapping(mapping), [mapping]);
  const characterCount = useMemo(() => toCodePoints(plaintext).length, [plaintext]);

  const handleEncode = () => {
    setEncodeError(null);

    if (!plaintext) {
      setEncodedOutput("");
      setLastStats(null);
      setEncodeError("Please enter a message to encode.");
      return;
    }

    if (!mappingValidation.valid) {
      setEncodeError(
        mappingValidation.errors[0] || "Active alphabet mapping is invalid. Please fix it first."
      );
      return;
    }

    const result = encodeMessage(plaintext, mapping);
    if (!result.ok) {
      setEncodeError(result.error || "Unable to encode message.");
      return;
    }

    setEncodedOutput(result.output);
    setLastStats(result.stats);
    showToast({
      title: "Message encoded",
      description: `Substituted ${result.stats.substitutedCount} letters using "${cipherName}".`,
      variant: "success",
    });
  };

  const handleClear = () => {
    setPlaintext("");
    setEncodedOutput("");
    setEncodeError(null);
    setLastStats(null);
  };

  const handleCopyEncoded = async () => {
    if (!encodedOutput) return;
    try {
      await navigator.clipboard.writeText(encodedOutput);
      setCopied(true);
      showToast({
        title: "Encoded message copied",
        description: "Send this secret text along with your CipherLink decoder URL.",
        variant: "success",
      });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast({
        title: "Clipboard unavailable",
        description: "Select and copy the encoded text manually.",
        variant: "error",
      });
    }
  };

  const handleDownloadTxt = () => {
    if (!encodedOutput) return;
    const safeSlug = cipherName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    downloadTextFile(`${safeSlug || "cipherlink"}-encoded.txt`, encodedOutput);
    showToast({
      title: "Downloaded .txt file",
      variant: "info",
    });
  };

  const handleGenerateShareLink = async () => {
    if (!mappingValidation.valid) return;
    setIsGeneratingLink(true);
    try {
      const response = await fetch("/api/ciphers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cipherName,
          mapping,
          expiresInDays,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to create sharing link.");
      }
      setShareResult(data as CreatedCipherResponse);
      showToast({
        title: "Sharing link generated",
        description: "Your receiver can now open this link to decode your message.",
        variant: "success",
      });
    } catch (error) {
      showToast({
        title: "Failed to create link",
        description: error instanceof Error ? error.message : "Unexpected error.",
        variant: "error",
      });
    } finally {
      setIsGeneratingLink(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Active alphabet banner */}
      <div className="glass-panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-xl border border-cyan-400/30 bg-cyan-500/15 p-2.5 text-cyan-300">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Active Alphabet
              </span>
              <span className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300">
                {usingCustomSaved ? "Loaded from Create Cipher" : "Default Preset"}
              </span>
            </div>
            <p className="mt-0.5 text-base font-semibold text-white">{cipherName}</p>
            <p className="mt-0.5 font-mono text-xs text-slate-400">
              Sample: a→{mapping.a} b→{mapping.b} c→{mapping.c} | A→{mapping.A} B→{mapping.B} C→{mapping.C}
            </p>
          </div>
        </div>

        <Link
          href="/create"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10"
        >
          <Settings2 className="h-4 w-4 text-cyan-400" />
          <span>Customize Alphabet</span>
        </Link>
      </div>

      {/* Encoder workspace */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Input */}
        <section className="glass-panel flex flex-col p-6">
          <div className="flex items-center justify-between">
            <label
              htmlFor="encoder-plaintext-input"
              className="text-sm font-semibold text-white"
            >
              Original Message
            </label>
            <span className="font-mono text-xs text-slate-400">
              {characterCount} {characterCount === 1 ? "character" : "characters"}
            </span>
          </div>

          <textarea
            id="encoder-plaintext-input"
            rows={9}
            value={plaintext}
            onChange={(e) => {
              setPlaintext(e.target.value);
              if (encodeError) setEncodeError(null);
            }}
            placeholder="Type or paste your message here... Numbers, spaces, punctuation, and emojis 🚀 are preserved."
            className="mt-3 w-full flex-1 resize-y rounded-xl border border-white/15 bg-navy-950/80 p-4 text-sm leading-relaxed text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
          />

          {encodeError && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{encodeError}</span>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleEncode}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
            >
              <Lock className="h-4 w-4" />
              <span>Encode Message</span>
            </button>

            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <Eraser className="h-4 w-4" />
              <span>Clear</span>
            </button>
          </div>
        </section>

        {/* Output */}
        <section className="glass-panel flex flex-col p-6">
          <div className="flex items-center justify-between">
            <label
              htmlFor="encoder-output-area"
              className="text-sm font-semibold text-white"
            >
              Encoded Secret Output
            </label>
            {lastStats && (
              <span className="font-mono text-xs text-cyan-300">
                {lastStats.substitutedCount} encoded · {lastStats.preservedCount} preserved
              </span>
            )}
          </div>

          <textarea
            id="encoder-output-area"
            rows={9}
            readOnly
            value={encodedOutput}
            placeholder="Your encoded secret code will appear here..."
            className="mt-3 w-full flex-1 resize-y rounded-xl border border-white/15 bg-navy-950/90 p-4 font-mono text-sm leading-relaxed text-cyan-200 placeholder-slate-500 focus:border-purple-400 focus:outline-none"
          />

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopyEncoded}
              disabled={!encodedOutput}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-500/15 px-4 py-2.5 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-500/25 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? "Copied!" : "Copy Encoded Message"}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadTxt}
              disabled={!encodedOutput}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download className="h-4 w-4" />
              <span>Download TXT</span>
            </button>
          </div>
        </section>
      </div>

      {/* Shareable Link generator right inside Encoder */}
      <ShareLink
        shareResult={shareResult}
        isGenerating={isGeneratingLink}
        canGenerate={mappingValidation.valid}
        onGenerate={handleGenerateShareLink}
        onRevoked={() => setShareResult(null)}
      />
    </div>
  );
}
