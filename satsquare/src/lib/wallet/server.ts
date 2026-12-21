import { NextResponse } from "next/server";
import { LnbitsClient, LnbitsError, normalizeLnbitsUrl } from "./lnbits";

/** LNbits client for the server set in LNBITS_URL. The key belongs to the user. */
export function lnbits(key?: string) {
  const url = process.env.LNBITS_URL;
  if (!url) throw new LnbitsError("LNbits is not configured on this server.", 503, true);
  return new LnbitsClient(normalizeLnbitsUrl(url), key);
}

export const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Turns an LNbits error into a response, without leaking anything else. */
export function lnbitsFailure(error: unknown) {
  if (error instanceof LnbitsError) {
    if (error.status === 503) return fail(error.message, 503);
    return fail(error.message, error.status >= 400 && error.status < 500 ? 400 : 502);
  }
  console.error("Wallet request failed:", error);
  return fail("The wallet request failed.", 500);
}

export const isSats = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) > 0;
