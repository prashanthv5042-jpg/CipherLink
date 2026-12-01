import React from "react";
import Link from "next/link";
import { AlertTriangle, KeyRound } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-navy-950/80">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-cyan-400" />
              <span className="text-base font-bold text-white">
                Cipher<span className="text-cyan-400">Link</span>
              </span>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
              Create custom 52-symbol substitution alphabets, encode secret messages in your
              browser, and share one-click decoder links without storing messages on the server.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Workflows
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li>
                <Link href="/create" className="transition hover:text-cyan-300">
                  1. Create Custom Alphabet
                </Link>
              </li>
              <li>
                <Link href="/encode" className="transition hover:text-cyan-300">
                  2. Encode Secret Message
                </Link>
              </li>
              <li>
                <Link href="/decode" className="transition hover:text-cyan-300">
                  3. Decode Shared Message
                </Link>
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
              <AlertTriangle className="h-4 w-4" />
              <span>Security Notice</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Substitution ciphers are designed for fun, learning, and lightweight obfuscation—not
              strong cryptographic security. Anyone with the sharing link can view the alphabet.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>CipherLink — Built with Next.js App Router, TypeScript, Prisma &amp; SQLite.</p>
          <p>Messages stay in your browser and are never saved to the database.</p>
        </div>
      </div>
    </footer>
  );
}
