import { afterAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { POST as createCipherHandler } from "@/app/api/ciphers/route";
import {
  DELETE as deleteCipherHandler,
  GET as getCipherHandler,
} from "@/app/api/ciphers/[publicId]/route";
import { prisma } from "@/lib/prisma";
import {
  decodeMessage,
  encodeMessage,
  generateRandomMapping,
} from "@/lib/cipher";

const createdPublicIds: string[] = [];

afterAll(async () => {
  if (createdPublicIds.length > 0) {
    await prisma.cipher.deleteMany({
      where: { publicId: { in: createdPublicIds } },
    });
  }
  await prisma.$disconnect();
});

describe("CipherLink API Route Handlers (/api/ciphers)", () => {
  it("creates a shareable cipher link, retrieves the mapping, and decodes a message", async () => {
    const mapping = generateRandomMapping();
    const request = new NextRequest("http://localhost:3000/api/ciphers", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": "127.0.0.10" },
      body: JSON.stringify({
        name: "Integration Test Cipher",
        mapping,
        expiresInDays: 30,
      }),
    });

    const createRes = await createCipherHandler(request);
    expect(createRes.status).toBe(201);

    const created = await createRes.json();
    expect(created.publicId).toBeTruthy();
    expect(created.name).toBe("Integration Test Cipher");
    expect(created.shareUrl).toBe(`http://localhost:3000/decode/${created.publicId}`);
    expect(created.id).toBeUndefined(); // Internal DB id must never be exposed
    createdPublicIds.push(created.publicId);

    // Encode locally using sender mapping
    const secretMessage = "Meet at 09:00 AM! 🚀";
    const encoded = encodeMessage(secretMessage, mapping);
    expect(encoded.ok).toBe(true);

    // Receiver opens shared link and fetches mapping
    const getReq = new NextRequest(
      `http://localhost:3000/api/ciphers/${created.publicId}`,
      { headers: { "x-forwarded-for": "127.0.0.11" } }
    );
    const getRes = await getCipherHandler(getReq, {
      params: Promise.resolve({ publicId: created.publicId }),
    });
    expect(getRes.status).toBe(200);

    const fetched = await getRes.json();
    expect(fetched.publicId).toBe(created.publicId);
    expect(fetched.name).toBe("Integration Test Cipher");
    expect(fetched.mapping).toEqual(mapping);
    expect(fetched.id).toBeUndefined();

    // Receiver decodes message using fetched mapping
    const decoded = decodeMessage(encoded.output, fetched.mapping);
    expect(decoded.ok).toBe(true);
    expect(decoded.output).toBe(secretMessage);
  });

  it("revokes a cipher link via DELETE and rejects subsequent GET requests", async () => {
    const mapping = generateRandomMapping();
    const createReq = new NextRequest("http://localhost:3000/api/ciphers", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": "127.0.0.12" },
      body: JSON.stringify({ name: "Revokable Cipher", mapping }),
    });
    const createRes = await createCipherHandler(createReq);
    const created = await createRes.json();
    createdPublicIds.push(created.publicId);

    const delReq = new NextRequest(
      `http://localhost:3000/api/ciphers/${created.publicId}`,
      { method: "DELETE", headers: { "x-forwarded-for": "127.0.0.12" } }
    );
    const delRes = await deleteCipherHandler(delReq, {
      params: Promise.resolve({ publicId: created.publicId }),
    });
    expect(delRes.status).toBe(200);

    const getAfterDelete = await getCipherHandler(
      new NextRequest(`http://localhost:3000/api/ciphers/${created.publicId}`, {
        headers: { "x-forwarded-for": "127.0.0.12" },
      }),
      { params: Promise.resolve({ publicId: created.publicId }) }
    );
    expect(getAfterDelete.status).toBe(410);
    const errBody = await getAfterDelete.json();
    expect(errBody.code).toBe("CIPHER_REVOKED");
  });

  it("rejects expired cipher links with 410 Gone", async () => {
    const mapping = generateRandomMapping();
    const expiredId = `expired_test_${Date.now()}`;
    createdPublicIds.push(expiredId);

    await prisma.cipher.create({
      data: {
        publicId: expiredId,
        name: "Expired Cipher",
        mapping,
        expiresAt: new Date(Date.now() - 60_000),
      },
    });

    const res = await getCipherHandler(
      new NextRequest(`http://localhost:3000/api/ciphers/${expiredId}`, {
        headers: { "x-forwarded-for": "127.0.0.13" },
      }),
      { params: Promise.resolve({ publicId: expiredId }) }
    );
    expect(res.status).toBe(410);
    const body = await res.json();
    expect(body.code).toBe("CIPHER_EXPIRED");
  });

  it("handles invalid IDs and unknown IDs properly", async () => {
    const invalidRes = await getCipherHandler(
      new NextRequest("http://localhost:3000/api/ciphers/bad!", {
        headers: { "x-forwarded-for": "127.0.0.14" },
      }),
      { params: Promise.resolve({ publicId: "bad!" }) }
    );
    expect(invalidRes.status).toBe(400);

    const missingRes = await getCipherHandler(
      new NextRequest("http://localhost:3000/api/ciphers/nonexistent_id_12345", {
        headers: { "x-forwarded-for": "127.0.0.14" },
      }),
      { params: Promise.resolve({ publicId: "nonexistent_id_12345" }) }
    );
    expect(missingRes.status).toBe(404);
  });

  it("rejects malformed JSON and invalid mappings on POST /api/ciphers", async () => {
    const malformedJsonReq = new NextRequest("http://localhost:3000/api/ciphers", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": "127.0.0.15" },
      body: "{bad json",
    });
    const malformedRes = await createCipherHandler(malformedJsonReq);
    expect(malformedRes.status).toBe(400);

    const duplicateMapping = generateRandomMapping();
    duplicateMapping.z = duplicateMapping.a;

    const dupReq = new NextRequest("http://localhost:3000/api/ciphers", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": "127.0.0.15" },
      body: JSON.stringify({ name: "Duplicate Test", mapping: duplicateMapping }),
    });
    const dupRes = await createCipherHandler(dupReq);
    expect(dupRes.status).toBe(400);

    const badExpiryReq = new NextRequest("http://localhost:3000/api/ciphers", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": "127.0.0.15" },
      body: JSON.stringify({
        name: "Bad Expiry",
        mapping: generateRandomMapping(),
        expiresInDays: -5,
      }),
    });
    const badExpiryRes = await createCipherHandler(badExpiryReq);
    expect(badExpiryRes.status).toBe(400);
  });
});
