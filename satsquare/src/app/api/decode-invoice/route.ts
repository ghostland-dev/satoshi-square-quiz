import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/currentUser";
import { fail, lnbits, lnbitsFailure } from "@/lib/wallet/server";

export async function POST(req: NextRequest) {
  try {
    if (!(await currentUser())) return fail("Sign in first.", 401);
    const { invoice } = await req.json().catch(() => ({}));
    if (typeof invoice !== "string" || !invoice.trim()) return fail("Paste an invoice.", 400);
    return NextResponse.json(await lnbits().decode(invoice.trim()));
  } catch (error) {
    return lnbitsFailure(error);
  }
}
