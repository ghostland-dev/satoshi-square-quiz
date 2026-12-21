import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/currentUser";
import { fail, isSats, lnbits, lnbitsFailure } from "@/lib/wallet/server";

/** Creates an invoice in the user's own LNbits wallet. */
export async function POST(req: NextRequest) {
  try {
    const user = await currentUser();
    if (!user) return fail("Sign in first.", 401);
    if (!user.walletId) return fail("Link an LNbits wallet first.", 400);

    const { amount, memo } = await req.json().catch(() => ({}));
    if (!isSats(amount)) return fail("The amount must be a whole number of sats.", 400);

    const invoice = await lnbits(user.walletId).createInvoice(amount, String(memo || "Sat Square").slice(0, 100));
    return NextResponse.json(invoice, { status: 201 });
  } catch (error) {
    return lnbitsFailure(error);
  }
}
