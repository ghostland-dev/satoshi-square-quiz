import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/currentUser";
import { fail, lnbits, lnbitsFailure } from "@/lib/wallet/server";

export const dynamic = "force-dynamic";

/** Tells whether an invoice of the user's wallet has been paid. */
export async function GET(req: NextRequest) {
  try {
    const user = await currentUser();
    if (!user) return fail("Sign in first.", 401);
    if (!user.walletId) return fail("Link an LNbits wallet first.", 400);
    const hash = new URL(req.url).searchParams.get("payment_hash");
    if (!hash) return fail("The payment hash is missing.", 400);
    return NextResponse.json({ paid: await lnbits(user.walletId).isPaid(hash) });
  } catch (error) {
    return lnbitsFailure(error);
  }
}
