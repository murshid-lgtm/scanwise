import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { eq } from "drizzle-orm";
import { db, users, accounts, sessions, verificationTokens } from "@/db";

const devLogin = process.env.ALLOW_DEV_LOGIN === "true" && process.env.NODE_ENV !== "production";

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: DrizzleAdapter(db, { usersTable: users, accountsTable: accounts, sessionsTable: sessions, verificationTokensTable: verificationTokens }),
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    ...(process.env.AUTH_GOOGLE_ID ? [Google] : []),
    ...(devLogin
      ? [Credentials({
          id: "dev",
          name: "Dev email",
          credentials: { email: { label: "Email" } },
          async authorize(c) {
            const email = String(c?.email ?? "").trim().toLowerCase();
            if (!/^[^\s@]+@[^\s@]+$/.test(email)) return null;
            let [u] = await db.select().from(users).where(eq(users.email, email));
            if (!u) [u] = await db.insert(users).values({ email, name: email.split("@")[0] }).returning();
            return { id: u.id, email: u.email, name: u.name };
          },
        })]
      : []),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user?.id) token.uid = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.uid) session.user.id = token.uid as string;
      return session;
    },
  },
});

export const providersAvailable = { google: !!process.env.AUTH_GOOGLE_ID, dev: devLogin };
