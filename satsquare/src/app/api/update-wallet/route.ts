import { NextRequest, NextResponse } from "next/server";
import prisma from "@/db/prisma";
import { currentUser } from "@/lib/currentUser";
import { fail, lnbits, lnbitsFailure } from "@/lib/wallet/server";

/** Links an LNbits wallet to the signed-in user, once LNbits accepts its invoice key. */
export async function POST(req: NextRequest) {
  try {
    const user = await currentUser();
    if (!user) return fail("Sign in first.", 401);
    const { invoiceKey } = await req.json().catch(() => ({}));
    if (typeof invoiceKey !== "string" || !invoiceKey.trim()) return fail("Enter the invoice key of your wallet.", 400);

    const key = invoiceKey.trim();
    const { name, balance } = await lnbits(key).wallet();
    await prisma.utilisateur.update({ where: { id: user.id }, data: { walletId: key, balance: BigInt(balance) } });
    return NextResponse.json({ name, balance });
  } catch (error) {
    return lnbitsFailure(error);
  }
}
