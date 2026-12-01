"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Eraser,
  ShieldAlert,
  Unlock,
} from "lucide-react";
import { decodeMessage, toCodePoints } from "@/lib/cipher";
import { downloadTextFile, formatDateTime } from "@/lib/utils";
import { useToast } from "@/components/Toast";
import type { PublicCipherData } from "@/types/cipher";

interface MessageDecoderProps {
  cipher: PublicCipherData;
}

export function MessageDecoder({ cipher }: MessageDecoderProps) {
  const { showToast } = useToast();

  const [ciphertext, setCiphertext] = useState("");
  const [decodedOutput, setDecodedOutput] = useState("");
  const [decodeError, setDecodeError] = useState<string | null>(null);
  const [lastStats, setLastStats] = useState<{
    totalCodePoints: number;
    substitutedCount: number;
    preservedCount: number;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const inputCount = useMemo(() => toCodePoints(ciphertext).length, [ciphertext]);

  const handleDecode = () => {
    setDecodeError(null);

    if (!ciphertext) {
      setDecodedOutput("");
      setLastStats(null);
      setDecodeError("Please paste an encrypted message to decode.");
      return;
    }

    const result = decodeMessage(ciphertext, cipher.mapping);
    if (!result.ok) {
      setDecodedOutput("");
      setLastStats(null);
      setDecodeError(result.error || "Failed to decode the message.");
      showToast({
        title: "Decoding blocked",
        description: "Unrecognized symbols detected. Original text was not corrupted.",
        variant: "error",
      });
      return;
    }

    setDecodedOutput(result.output);
    setLastStats(result.stats);
    showToast({
      title: "Message decoded",
      description: `Decoded ${result.stats.substitutedCount} symbols successfully.`,
      variant: "success",
    });
  };

  const handleClear = () => {
    setCiphertext("");
    setDecodedOutput("");
    setDecodeError(null);
    setLastStats(null);
  };

  const handleCopyResult = async () => {
    if (!decodedOutput) return;
    try {
      await navigator.clipboard.writeText(decodedOutput);
      setCopied(true);
      showToast({
        title: "Decoded message copied",
        variant: "success",
      });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast({
        title: "Clipboard unavailable",
        description: "Please copy the decoded text manually.",
        variant: "error",
      });
    }
  };

  const handleDownloadTxt = () => {
    if (!decodedOutput) return;
    const safeSlug = cipher.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    downloadTextFile(`${safeSlug || "cipherlink"}-decoded.txt`, decodedOutput);
    showToast({
      title: "Downloaded .txt file",
      variant: "info",
    });
  };

  return (
    <div className="space-y-6">
      {/* Loaded cipher header */}
      <div className="glass-panel flex flex-col gap-4 border-cyan-400/25 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 p-2.5 text-emerald-300">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                Alphabet Configuration Loaded
              </span>
              <span className="font-mono text-xs text-slate-400">
                ID: {cipher.publicId}
              </span>
            </div>
            <h1 className="mt-1 text-xl font-bold text-white">{cipher.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-cyan-400" />
                Expires: {formatDateTime(cipher.expiresAt)}
              </span>
              <span>52 unique symbols verified</span>
            </div>
          </div>
        </div>

        <Link
          href="/create"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10 sm:text-sm"
        >
          <span>Create Your Own Cipher</span>
        </Link>
      </div>

      {/* Security reminder */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/10 p-4 text-xs text-amber-100">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <p className="leading-relaxed">
          <strong>Important:</strong> Having a valid sharing link proves the alphabet exists, not
          who sent the message or that the message is authentic. Substitution ciphers are not strong
          cryptography—avoid using CipherLink for sensitive passwords or financial secrets.
        </p>
      </div>

      {/* Decoder workspace */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Encrypted input */}
        <section className="glass-panel flex flex-col p-6">
          <div className="flex items-center justify-between">
            <label
              htmlFor="decoder-ciphertext-input"
              className="text-sm font-semibold text-white"
            >
              Encrypted Message
            </label>
            <span className="font-mono text-xs text-slate-400">
              {inputCount} {inputCount === 1 ? "symbol" : "symbols"}
            </span>
          </div>

          <textarea
            id="decoder-ciphertext-input"
            rows={9}
            value={ciphertext}
            onChange={(e) => {
              setCiphertext(e.target.value);
              if (decodeError) setDecodeError(null);
            }}
            placeholder="Paste the encoded secret message here..."
            className="mt-3 w-full flex-1 resize-y rounded-xl border border-white/15 bg-navy-950/80 p-4 font-mono text-sm leading-relaxed text-cyan-200 placeholder-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
          />

          {decodeError && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs leading-relaxed text-rose-200"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{decodeError}</span>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDecode}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-purple-500/20 transition hover:brightness-110"
            >
              <Unlock className="h-4 w-4" />
              <span>Decode Message</span>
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

        {/* Decoded output */}
        <section className="glass-panel flex flex-col p-6">
          <div className="flex items-center justify-between">
            <label
              htmlFor="decoder-plaintext-output"
              className="text-sm font-semibold text-white"
            >
              Decoded Readable Message
            </label>
            {lastStats && (
              <span className="font-mono text-xs text-emerald-300">
                {lastStats.substitutedCount} decoded · {lastStats.preservedCount} preserved
              </span>
            )}
          </div>

          <textarea
            id="decoder-plaintext-output"
            rows={9}
            readOnly
            value={decodedOutput}
            placeholder="Your original readable message will appear here..."
            className="mt-3 w-full flex-1 resize-y rounded-xl border border-white/15 bg-navy-950/90 p-4 text-sm leading-relaxed text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
          />

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopyResult}
              disabled={!decodedOutput}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-500/15 px-4 py-2.5 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-500/25 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? "Copied!" : "Copy Result"}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadTxt}
              disabled={!decodedOutput}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download className="h-4 w-4" />
              <span>Download TXT</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
