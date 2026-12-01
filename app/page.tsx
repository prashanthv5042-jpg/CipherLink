import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  KeyRound,
  Link2,
  Lock,
  ShieldAlert,
  Sparkles,
  Unlock,
} from "lucide-react";

const STEPS = [
  {
    step: "01",
    title: "Design Your 52-Symbol Alphabet",
    description:
      "Assign a unique Unicode symbol to each lowercase (a–z) and uppercase (A–Z) letter, or generate a randomized alphabet in one click.",
    icon: KeyRound,
    accent: "text-cyan-300 border-cyan-400/30 bg-cyan-500/15",
  },
  {
    step: "02",
    title: "Encode Your Secret Message",
    description:
      "Type your message in the browser encoder. Every letter is converted while spaces, numbers, punctuation, and emojis stay untouched.",
    icon: Lock,
    accent: "text-blue-300 border-blue-400/30 bg-blue-500/15",
  },
  {
    step: "03",
    title: "Share the Decoder Link",
    description:
      "Generate a unique decoder URL. Your receiver opens the link, pastes the encoded text, and instantly restores the original message.",
    icon: Link2,
    accent: "text-purple-300 border-purple-400/30 bg-purple-500/15",
  },
];

const FEATURES = [
  {
    title: "Full 52-Letter Coverage",
    description:
      "Separate unique mappings for both lowercase and uppercase English letters, preserving exact casing when decoded.",
    icon: Sparkles,
  },
  {
    title: "Unicode-Safe Engine",
    description:
      "Iterates over true Unicode code points so emojis, mathematical symbols, and Greek letters never get split or corrupted.",
    icon: CheckCircle2,
  },
  {
    title: "Zero Message Storage",
    description:
      "Only your symbol alphabet configuration is saved in the database. Plaintext and encoded messages never leave your device.",
    icon: ShieldAlert,
  },
  {
    title: "Expiring & Revocable Links",
    description:
      "Set links to expire automatically (default 30 days) or revoke a sharing link at any moment to block future decoding.",
    icon: Clock,
  },
  {
    title: "Instant Copy & TXT Export",
    description:
      "Copy encoded messages, decoded text, or JSON alphabet configurations to your clipboard, or export messages as .txt files.",
    icon: FileText,
  },
  {
    title: "Strict Error Detection",
    description:
      "Detects duplicate mappings before saving and catches unrecognized symbols or plain English text during decoding.",
    icon: AlertTriangle,
  },
];

export default function HomePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      {/* Hero section */}
      <section className="glass-panel relative overflow-hidden p-8 sm:p-12 lg:p-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan-500/15 blur-3xl animate-pulse-glow"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-purple-600/15 blur-3xl animate-pulse-glow"
        />

        <div className="relative mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-300">
            <KeyRound className="h-3.5 w-3.5" />
            <span>CipherLink Custom Code Exchange</span>
          </div>

          <h1 className="mt-6 bg-gradient-to-r from-white via-cyan-100 to-purple-200 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-5xl lg:text-6xl">
            Your Words. Your Secret Code.
          </h1>

          <p className="mt-5 text-base leading-relaxed text-slate-300 sm:text-lg">
            Build your own 52-symbol substitution alphabet, transform everyday messages into custom
            secret code, and share a one-click decoder link with friends—without ever storing your
            messages on a server.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/create"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-500/25 transition hover:brightness-110"
            >
              <span>Get Started</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/encode"
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-5 py-3 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
            >
              <Lock className="h-4 w-4" />
              <span>Create Secret Code</span>
            </Link>

            <Link
              href="/decode"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
            >
              <Unlock className="h-4 w-4 text-purple-300" />
              <span>Decode Secret Message</span>
            </Link>
          </div>
        </div>
      </section>

      {/* How it works (3 steps) */}
      <section aria-labelledby="how-it-works-heading" className="mt-16">
        <div className="text-center">
          <h2 id="how-it-works-heading" className="text-2xl font-bold text-white sm:text-3xl">
            How CipherLink Works
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Three straightforward steps from custom alphabet to decoded message.
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {STEPS.map(({ step, title, description, icon: Icon, accent }) => (
            <div key={step} className="glass-card flex flex-col p-6">
              <div className="flex items-center justify-between">
                <div className={`rounded-xl border p-3 ${accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <span className="font-mono text-xs font-bold tracking-widest text-slate-500">
                  STEP {step}
                </span>
              </div>
              <h3 className="mt-5 text-lg font-semibold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section aria-labelledby="features-heading" className="mt-16">
        <div className="text-center">
          <h2 id="features-heading" className="text-2xl font-bold text-white sm:text-3xl">
            Built for Reliability &amp; Clarity
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Client-side encoding paired with strict server-side alphabet validation.
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ title, description, icon: Icon }) => (
            <div key={title} className="glass-card p-6">
              <div className="inline-flex rounded-xl border border-white/10 bg-navy-950/70 p-2.5 text-cyan-300">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-white">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Security Disclaimer */}
      <section aria-labelledby="security-disclaimer-heading" className="mt-16">
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="inline-flex shrink-0 rounded-xl border border-amber-400/30 bg-amber-500/15 p-3 text-amber-300">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <h2
                id="security-disclaimer-heading"
                className="text-lg font-bold text-amber-200"
              >
                Security Disclaimer: Substitution Ciphers Are Not Strong Encryption
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-amber-100/85">
                CipherLink uses a monoalphabetic substitution cipher. Even with custom Unicode
                symbols, substitution ciphers can be broken with frequency analysis and should{" "}
                <strong>never</strong> be used to protect passwords, financial details, or sensitive
                personal data. Also treat your sharing link as a bearer token: anyone who has the
                link can retrieve the alphabet configuration until it expires or is revoked.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
