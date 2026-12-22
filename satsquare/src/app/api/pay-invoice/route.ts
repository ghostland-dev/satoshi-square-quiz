import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/currentUser";
import { fail, lnbits, lnbitsFailure } from "@/lib/wallet/server";

/**
 * Pays an invoice from the user's own wallet. The admin key is sent with each
 * payment and is never stored. The server's prize wallet is never used here.
 */
export async function POST(req: NextRequest) {
  try {
    if (!(await currentUser())) return fail("Sign in first.", 401);

    const { invoice, adminKey } = await req.json().catch(() => ({}));
    if (typeof invoice !== "string" || !invoice.trim()) return fail("Paste an invoice.", 400);
    if (typeof adminKey !== "string" || !adminKey.trim()) return fail("Enter the admin key of your wallet.", 400);

    return NextResponse.json(await lnbits(adminKey.trim()).pay(invoice.trim()), { status: 201 });
  } catch (error) {
    return lnbitsFailure(error);
  }
}
