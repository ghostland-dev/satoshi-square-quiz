import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/options";
import prisma from "@/db/prisma";

/** The signed-in user, read from the session and never from the request body. */
export async function currentUser() {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;
  return email ? prisma.utilisateur.findUnique({ where: { email } }) : null;
}
