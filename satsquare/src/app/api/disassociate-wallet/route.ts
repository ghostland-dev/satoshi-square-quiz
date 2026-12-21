import { NextResponse } from "next/server";
import prisma from "@/db/prisma";
import { currentUser } from "@/lib/currentUser";
import { fail } from "@/lib/wallet/server";

/** Removes the wallet linked to the signed-in user. */
export async function POST() {
  try {
    const user = await currentUser();
    if (!user) return fail("Sign in first.", 401);
    await prisma.utilisateur.update({ where: { id: user.id }, data: { walletId: null, balance: null } });
    return NextResponse.json({ message: "Wallet unlinked." });
  } catch (error) {
    console.error("Unlinking the wallet failed:", error);
    return fail("The wallet could not be unlinked.", 500);
  }
}
