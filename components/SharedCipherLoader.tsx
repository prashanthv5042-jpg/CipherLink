"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Clock, Loader2, ShieldX } from "lucide-react";
import { MessageDecoder } from "@/components/MessageDecoder";
import type { PublicCipherData } from "@/types/cipher";

interface SharedCipherLoaderProps {
  publicId: string;
}

type LoadState =
  | { status: "loading" }
  | { status: "ready"; cipher: PublicCipherData }
  | { status: "error"; message: string; code?: string };

export function SharedCipherLoader({ publicId }: SharedCipherLoaderProps) {
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let active = true;

    async function fetchCipher() {
      setState({ status: "loading" });
      try {
        const response = await fetch(`/api/ciphers/${encodeURIComponent(publicId)}`, {
          cache: "no-store",
        });
        const data = await response.json();

        if (!active) return;

        if (!response.ok) {
          setState({
            status: "error",
            message: data.error || "Unable to load this cipher link.",
            code: data.code,
          });
          return;
        }

        setState({
          status: "ready",
          cipher: data as PublicCipherData,
        });
      } catch {
        if (!active) return;
        setState({
          status: "error",
          message: "Network error while loading the cipher configuration. Please refresh.",
        });
      }
    }

    fetchCipher();
    return () => {
      active = false;
    };
  }, [publicId]);

  if (state.status === "loading") {
    return (
      <div className="glass-panel mx-auto max-w-2xl p-10 text-center">
        <Loader2 className="mx-auto h-10 w-10 animate-spin text-cyan-400" />
        <h1 className="mt-4 text-xl font-semibold text-white">
          Loading Cipher Configuration...
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Retrieving and verifying the 52-letter symbol mapping for this link.
        </p>
      </div>
    );
  }

  if (state.status === "error") {
    const isRevoked = state.code === "CIPHER_REVOKED";
    const isExpired = state.code === "CIPHER_EXPIRED";
    const Icon = isRevoked ? ShieldX : isExpired ? Clock : AlertCircle;

    return (
      <div className="glass-panel mx-auto max-w-2xl border-rose-500/30 p-8 text-center sm:p-10">
        <div className="mx-auto inline-flex rounded-2xl border border-rose-500/30 bg-rose-500/15 p-4 text-rose-400">
          <Icon className="h-8 w-8" />
        </div>
        <h1 className="mt-5 text-2xl font-bold text-white">
          {isRevoked
            ? "Cipher Link Revoked"
            : isExpired
            ? "Cipher Link Expired"
            : "Cipher Link Unavailable"}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">{state.message}</p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/decode"
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Try Another Link</span>
          </Link>
          <Link
            href="/create"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
          >
            <span>Create New Cipher</span>
          </Link>
        </div>
      </div>
    );
  }

  return <MessageDecoder cipher={state.cipher} />;
}
