import "server-only";
import { NextResponse } from "next/server";
import { sameOrigin } from "./request";

export const json = (data: unknown, status = 200, extra?: Record<string, string>) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store", ...extra } });

export const fail = (error: string, status = 400, extra?: Record<string, unknown>) =>
  json({ ok: false, error, ...extra }, status);

/** Parse a same-origin JSON POST body (max 16 KB). Returns null on any problem. */
export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  if (!sameOrigin(req)) return null;
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > 16_384) return null;
  try {
    const text = await req.text();
    if (text.length > 16_384) return null;
    const data = JSON.parse(text);
    return data && typeof data === "object" && !Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}
