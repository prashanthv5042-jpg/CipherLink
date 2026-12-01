import { NextRequest, NextResponse } from "next/server";
import { createCipherInDb } from "@/lib/cipher-service";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const clientIp = getClientIp(request.headers);
  const rate = checkRateLimit(`create-cipher:${clientIp}`, 30, 60_000);

  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: "Too many cipher creation requests. Please wait a moment and try again.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSeconds),
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Malformed JSON request body." },
      { status: 400 }
    );
  }

  try {
    const origin =
      request.nextUrl?.origin ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "http://localhost:3000";

    const result = await createCipherInDb(body, origin);
    if (!result.ok) {
      return NextResponse.json(
        {
          error: result.error,
          ...(result.details ? { details: result.details } : {}),
        },
        { status: result.status }
      );
    }

    return NextResponse.json(result.data, {
      status: result.status,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    // Log only high-level diagnostic info; never log mappings or secret messages
    console.error("Failed to create cipher:", err instanceof Error ? err.message : "Unknown error");
    return NextResponse.json(
      { error: "Unable to save cipher configuration. Please try again." },
      { status: 500 }
    );
  }
}
