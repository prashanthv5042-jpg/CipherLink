import React from "react";
import { Lock } from "lucide-react";
import { MessageEncoder } from "@/components/MessageEncoder";

export const metadata = {
  title: "Encode Message — CipherLink",
  description:
    "Convert readable messages into your custom substitution code without saving messages to any server.",
};

export default function EncodePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-blue-300">
          <Lock className="h-3.5 w-3.5" />
          <span>Step 2 · Message Encoder</span>
        </div>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Encode Secret Message
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-400 sm:text-base">
          Type or paste your message below. Lowercase and uppercase letters are substituted using
          your active cipher alphabet while spaces, numbers, punctuation, and emojis are preserved.
        </p>
      </header>

      <MessageEncoder />
    </div>
  );
}
