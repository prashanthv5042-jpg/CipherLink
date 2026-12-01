import { NextRequest, NextResponse } from "next/server";
import {
  getPublicCipherFromDb,
  revokeCipherInDb,
} from "@/lib/cipher-service";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

interface RouteContext {
  params: Promise<{ publicId: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  const clientIp = getClientIp(request.headers);
  const rate = checkRateLimit(`get-cipher:${clientIp}`, 60, 60_000);

  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment and try again." },
      {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSeconds),
        },
      }
    );
  }

  try {
    const { publicId } = await context.params;
    const result = await getPublicCipherFromDb(publicId);

    if (!result.ok) {
      return NextResponse.json(
        {
          error: result.error,
          ...(result.code ? { code: result.code } : {}),
        },
        {
          status: result.status,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    return NextResponse.json(result.data, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Failed to retrieve cipher:", err instanceof Error ? err.message : "Unknown error");
    return NextResponse.json(
      { error: "Unable to retrieve cipher configuration." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const clientIp = getClientIp(request.headers);
  const rate = checkRateLimit(`delete-cipher:${clientIp}`, 20, 60_000);

  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment and try again." },
      {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSeconds),
        },
      }
    );
  }

  try {
    const { publicId } = await context.params;
    const result = await revokeCipherInDb(publicId);

    if (!result.ok) {
      return NextResponse.json(
        {
          error: result.error,
          ...(result.code ? { code: result.code } : {}),
        },
        { status: result.status }
      );
    }

    return NextResponse.json(result.data, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Failed to revoke cipher:", err instanceof Error ? err.message : "Unknown error");
    return NextResponse.json(
      { error: "Unable to revoke cipher link." },
      { status: 500 }
    );
  }
}
