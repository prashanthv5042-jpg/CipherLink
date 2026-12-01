import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import {
  PUBLIC_ID_REGEX,
  normalizeCipherMapping,
  validateCipherMapping,
  validateCreateCipherPayload,
} from "@/lib/validation";
import type { CipherMapping, PublicCipherData } from "@/types/cipher";

export type ServiceResult<T> =
  | { ok: true; status: number; data: T }
  | {
      ok: false;
      status: number;
      error: string;
      code?: string;
      details?: Record<string, string>;
    };

export function generatePublicCipherId(): string {
  return crypto.randomBytes(16).toString("base64url");
}

export async function createCipherInDb(
  rawBody: unknown,
  originUrl: string
): Promise<
  ServiceResult<{
    publicId: string;
    name: string;
    createdAt: string;
    expiresAt: string | null;
    sharePath: string;
    shareUrl: string;
  }>
> {
  const validation = validateCreateCipherPayload(rawBody);
  if (!validation.ok) {
    return {
      ok: false,
      status: 400,
      error: validation.error,
      details: validation.details,
    };
  }

  const { name, mapping, expiresAt } = validation.data;
  const publicId = generatePublicCipherId();

  const created = await prisma.cipher.create({
    data: {
      publicId,
      name,
      mapping,
      expiresAt,
    },
    select: {
      publicId: true,
      name: true,
      createdAt: true,
      expiresAt: true,
    },
  });

  const cleanOrigin = originUrl.replace(/\/+$/, "");
  const sharePath = `/decode/${created.publicId}`;

  return {
    ok: true,
    status: 201,
    data: {
      publicId: created.publicId,
      name: created.name,
      createdAt: created.createdAt.toISOString(),
      expiresAt: created.expiresAt ? created.expiresAt.toISOString() : null,
      sharePath,
      shareUrl: `${cleanOrigin}${sharePath}`,
    },
  };
}

export async function getPublicCipherFromDb(
  publicId: string
): Promise<ServiceResult<PublicCipherData>> {
  if (!PUBLIC_ID_REGEX.test(publicId)) {
    return {
      ok: false,
      status: 400,
      error: "Invalid cipher ID format.",
      code: "INVALID_ID",
    };
  }

  const record = await prisma.cipher.findUnique({
    where: { publicId },
    select: {
      publicId: true,
      name: true,
      mapping: true,
      createdAt: true,
      expiresAt: true,
      revokedAt: true,
    },
  });

  if (!record) {
    return {
      ok: false,
      status: 404,
      error: "Cipher link not found. Please check the URL and try again.",
      code: "CIPHER_NOT_FOUND",
    };
  }

  if (record.revokedAt !== null) {
    return {
      ok: false,
      status: 410,
      error: "This cipher link has been revoked by its creator and can no longer be used.",
      code: "CIPHER_REVOKED",
    };
  }

  if (record.expiresAt !== null && record.expiresAt.getTime() <= Date.now()) {
    return {
      ok: false,
      status: 410,
      error: "This cipher link has expired and is no longer active.",
      code: "CIPHER_EXPIRED",
    };
  }

  const mappingCheck = validateCipherMapping(record.mapping);
  if (!mappingCheck.valid) {
    return {
      ok: false,
      status: 500,
      error: "Stored cipher configuration failed integrity verification.",
      code: "CORRUPT_MAPPING",
    };
  }

  return {
    ok: true,
    status: 200,
    data: {
      publicId: record.publicId,
      name: record.name,
      mapping: normalizeCipherMapping(record.mapping as CipherMapping),
      createdAt: record.createdAt.toISOString(),
      expiresAt: record.expiresAt ? record.expiresAt.toISOString() : null,
    },
  };
}

export async function revokeCipherInDb(
  publicId: string
): Promise<
  ServiceResult<{
    publicId: string;
    revokedAt: string;
    alreadyRevoked: boolean;
    message: string;
  }>
> {
  if (!PUBLIC_ID_REGEX.test(publicId)) {
    return {
      ok: false,
      status: 400,
      error: "Invalid cipher ID format.",
      code: "INVALID_ID",
    };
  }

  const existing = await prisma.cipher.findUnique({
    where: { publicId },
    select: {
      publicId: true,
      revokedAt: true,
    },
  });

  if (!existing) {
    return {
      ok: false,
      status: 404,
      error: "Cipher link not found.",
      code: "CIPHER_NOT_FOUND",
    };
  }

  if (existing.revokedAt !== null) {
    return {
      ok: true,
      status: 200,
      data: {
        publicId: existing.publicId,
        revokedAt: existing.revokedAt.toISOString(),
        alreadyRevoked: true,
        message: "This cipher link was already revoked.",
      },
    };
  }

  const updated = await prisma.cipher.update({
    where: { publicId },
    data: { revokedAt: new Date() },
    select: {
      publicId: true,
      revokedAt: true,
    },
  });

  return {
    ok: true,
    status: 200,
    data: {
      publicId: updated.publicId,
      revokedAt: updated.revokedAt!.toISOString(),
      alreadyRevoked: false,
      message: "Cipher link revoked. Anyone opening the link can no longer retrieve the alphabet.",
    },
  };
}
