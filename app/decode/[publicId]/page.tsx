import React from "react";
import { SharedCipherLoader } from "@/components/SharedCipherLoader";

export const metadata = {
  title: "Shared Cipher Decoder — CipherLink",
  description: "Decode a secret message using a shared CipherLink alphabet configuration.",
};

interface SharedCipherPageProps {
  params: Promise<{ publicId: string }>;
}

export default async function SharedCipherPage({ params }: SharedCipherPageProps) {
  const { publicId } = await params;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SharedCipherLoader publicId={publicId} />
    </div>
  );
}
