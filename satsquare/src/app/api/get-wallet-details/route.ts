import { NextResponse } from "next/server";
import { currentUser } from "@/lib/currentUser";
import { fail, lnbits, lnbitsFailure } from "@/lib/wallet/server";

export const dynamic = "force-dynamic";

/** Name and balance, in sats, of the wallet linked to the user. */
export async function GET() {
  try {
    const user = await currentUser();
    if (!user) return fail("Sign in first.", 401);
    if (!user.walletId) return fail("No wallet is linked.", 404);
    const { name, balance } = await lnbits(user.walletId).wallet();
    return NextResponse.json({ name, balance });
  } catch (error) {
    return lnbitsFailure(error);
  }
}
