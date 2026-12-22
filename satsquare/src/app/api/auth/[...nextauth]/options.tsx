import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcrypt";
import prisma from "@/db/prisma";
import { DEMO } from "@/lib/demo";

/** The demo password is public, so a production server only accepts it when told to. */
const demoLoginAllowed = () =>
  process.env.NODE_ENV !== "production" || process.env.ALLOW_DEMO_LOGIN === "1";

async function ensureDemoUser() {
  const existing = await prisma.utilisateur.findFirst({
    where: { email: DEMO.email },
  });
  if (existing) return existing;

  let role = await prisma.role.findFirst({ where: { nom: "Admin" } });
  if (!role) {
    role = await prisma.role.create({ data: { nom: "Admin" } });
  }

  const hashed = await bcrypt.hash(DEMO.password, 10);
  return prisma.utilisateur.create({
    data: {
      email: DEMO.email,
      pseudo: DEMO.username,
      mot_de_passe: hashed,
      statutCompte: true,
      roleId: role.id,
    },
  });
}

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: "/auth/signin",
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "text", placeholder: DEMO.email },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.password || !credentials?.email) {
          return null;
        }

        if (credentials.email === DEMO.email && !demoLoginAllowed()) return null;

        if (
          credentials.email === DEMO.email &&
          credentials.password === DEMO.password
        ) {
          try {
            return await ensureDemoUser();
          } catch {
            return null;
          }
        }

        const user = await prisma.utilisateur.findFirst({
          where: { email: credentials.email },
        });

        if (user && (await bcrypt.compare(credentials.password, user.mot_de_passe))) {
          return user;
        }

        return null;
      },
    }),
  ],
};
