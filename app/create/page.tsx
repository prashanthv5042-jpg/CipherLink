import React from "react";
import { KeyRound } from "lucide-react";
import { AlphabetEditor } from "@/components/AlphabetEditor";

export const metadata = {
  title: "Create Custom Cipher — CipherLink",
  description:
    "Configure unique Unicode symbols for all 52 English letters and generate a shareable decoder link.",
};

export default function CreateCipherPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-cyan-300">
          <KeyRound className="h-3.5 w-3.5" />
          <span>Step 1 · Alphabet Generator</span>
        </div>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Create Custom Cipher Alphabet
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-400 sm:text-base">
          Assign a unique Unicode symbol to all 26 lowercase and 26 uppercase English letters.
          Your configuration updates automatically for the Encoder, and you can generate a
          shareable decoder link below when ready.
        </p>
      </header>

      <AlphabetEditor />
    </div>
  );
}
