"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Link2, Unlock } from "lucide-react";
import { extractPublicIdFromInput } from "@/lib/utils";
import { PUBLIC_ID_REGEX } from "@/lib/validation";

export default function DecodeLandingPage() {
  const router = useRouter();
  const [linkOrId, setLinkOrId] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleOpenCipher = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const extracted = extractPublicIdFromInput(linkOrId);
    if (!extracted) {
      setError("Please paste a CipherLink decoder URL or cipher ID.");
      return;
    }

    if (!PUBLIC_ID_REGEX.test(extracted)) {
      setError(
        "That doesn't look like a valid CipherLink ID. Check the sharing link and try again."
      );
      return;
    }

    router.push(`/decode/${encodeURIComponent(extracted)}`);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="mb-8 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-purple-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-purple-300">
          <Unlock className="h-3.5 w-3.5" />
          <span>Step 3 · Receiver Workflow</span>
        </div>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Decode a Secret Message
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-400 sm:text-base">
          Paste the sharing link or cipher ID given to you by the sender to load their custom
          alphabet and decode your message.
        </p>
      </header>

      <section className="glass-panel p-6 sm:p-8">
        <form onSubmit={handleOpenCipher} className="space-y-4">
          <div>
            <label
              htmlFor="decoder-link-input"
              className="block text-sm font-semibold text-white"
            >
              Sharing Link or Cipher ID
            </label>
            <div className="mt-2 flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="decoder-link-input"
                  type="text"
                  value={linkOrId}
                  onChange={(e) => {
                    setLinkOrId(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="https://your-domain.com/decode/abc123... or abc123..."
                  className="w-full rounded-xl border border-white/15 bg-navy-950/80 py-3 pl-10 pr-4 font-mono text-sm text-cyan-200 placeholder-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
                />
              </div>
              <button
                type="submit"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-500/20 transition hover:brightness-110"
              >
                <span>Load Cipher</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-rose-300">
              {error}
            </p>
          )}
        </form>

        <div className="mt-6 border-t border-white/10 pt-5 text-xs text-slate-400">
          Don&apos;t have a sharing link yet?{" "}
          <Link href="/create" className="font-semibold text-cyan-300 hover:underline">
            Create your own custom cipher alphabet
          </Link>{" "}
          or{" "}
          <Link href="/encode" className="font-semibold text-cyan-300 hover:underline">
            encode a message
          </Link>{" "}
          to generate one.
        </div>
      </section>
    </div>
  );
}
