"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useToast } from "@/components/Toast";
import { formatDateTime } from "@/lib/utils";
import type { CreatedCipherResponse } from "@/types/cipher";

interface ShareLinkProps {
  shareResult: CreatedCipherResponse | null;
  isGenerating: boolean;
  canGenerate: boolean;
  onGenerate: () => void;
  onRevoked: () => void;
}

export function ShareLink({
  shareResult,
  isGenerating,
  canGenerate,
  onGenerate,
  onRevoked,
}: ShareLinkProps) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);
  const [confirmingRevoke, setConfirmingRevoke] = useState(false);
  const [isRevoking, setIsRevoking] = useState(false);
  const [isRevoked, setIsRevoked] = useState(false);

  const handleCopyUrl = async () => {
    if (!shareResult) return;
    try {
      await navigator.clipboard.writeText(shareResult.shareUrl);
      setCopied(true);
      showToast({
        title: "Sharing link copied",
        description: "Send this link to your receiver so they can decode messages.",
        variant: "success",
      });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast({
        title: "Clipboard unavailable",
        description: "Please copy the link manually from the field.",
        variant: "error",
      });
    }
  };

  const handleRevoke = async () => {
    if (!shareResult) return;
    setIsRevoking(true);
    try {
      const response = await fetch(`/api/ciphers/${encodeURIComponent(shareResult.publicId)}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Could not revoke cipher link.");
      }

      setIsRevoked(true);
      setConfirmingRevoke(false);
      onRevoked();
      showToast({
        title: "Cipher link revoked",
        description: data.message || "The sharing link is now permanently disabled.",
        variant: "info",
      });
    } catch (error) {
      showToast({
        title: "Revocation failed",
        description: error instanceof Error ? error.message : "Unexpected error.",
        variant: "error",
      });
    } finally {
      setIsRevoking(false);
    }
  };

  return (
    <section
      aria-labelledby="share-link-heading"
      className="glass-panel border-purple-500/20 p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Link2 className="h-5 w-5 text-purple-400" />
            <h2 id="share-link-heading" className="text-lg font-semibold text-white">
              Shareable Decoder Link
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Save only your 52-symbol alphabet to the database and generate a unique decoder link.
            Messages are never stored.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setIsRevoked(false);
            setConfirmingRevoke(false);
            onGenerate();
          }}
          disabled={isGenerating || !canGenerate}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Generating Link...</span>
            </>
          ) : (
            <>
              <Link2 className="h-4 w-4" />
              <span>Generate Sharing Link</span>
            </>
          )}
        </button>
      </div>

      {!canGenerate && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
          <span>
            Fix all alphabet mapping validation errors above before generating a sharing link.
          </span>
        </div>
      )}

      {shareResult && (
        <div className="mt-5 space-y-4 rounded-xl border border-white/10 bg-navy-950/70 p-4 animate-fade-up">
          {isRevoked ? (
            <div className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
              <div>
                <p className="font-semibold">This sharing link has been revoked.</p>
                <p className="mt-1 text-xs text-rose-200/80">
                  Receivers opening this URL will be denied access. You can generate a brand-new
                  link anytime.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <label htmlFor="generated-share-url" className="sr-only">
                  Generated sharing URL
                </label>
                <input
                  id="generated-share-url"
                  type="text"
                  readOnly
                  value={shareResult.shareUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full rounded-xl border border-cyan-400/30 bg-navy-900 px-3.5 py-2.5 font-mono text-xs text-cyan-200 focus:outline-none focus:ring-2 focus:ring-cyan-400 sm:text-sm"
                />
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-500/15 px-4 py-2.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 sm:text-sm"
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    <span>{copied ? "Copied" : "Copy URL"}</span>
                  </button>
                  <Link
                    href={shareResult.sharePath}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10 sm:text-sm"
                  >
                    <span>Open</span>
                    <ExternalLink className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs text-slate-400">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-cyan-400" />
                    Expires: <strong className="text-slate-200">{formatDateTime(shareResult.expiresAt)}</strong>
                  </span>
                  <span>
                    Bearer link: anyone with this URL can retrieve the alphabet.
                  </span>
                </div>

                {!confirmingRevoke ? (
                  <button
                    type="button"
                    onClick={() => setConfirmingRevoke(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Revoke Link</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-1.5">
                    <span className="text-xs font-medium text-rose-200">
                      Revoke permanently?
                    </span>
                    <button
                      type="button"
                      onClick={handleRevoke}
                      disabled={isRevoking}
                      className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
                    >
                      {isRevoking ? "Revoking..." : "Confirm"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingRevoke(false)}
                      disabled={isRevoking}
                      className="rounded-lg border border-white/15 px-2.5 py-1 text-xs text-slate-300 transition hover:bg-white/10"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
