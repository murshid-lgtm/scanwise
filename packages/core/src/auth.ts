import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { eq } from "drizzle-orm";
import { db, users, accounts, sessions, verificationTokens } from "@core/db";
import { isOurUrl } from "@core/lib/apps";

const devLogin = process.env.ALLOW_DEV_LOGIN === "true" && process.env.NODE_ENV !== "production";

/* One sign-in for Scanwise and Tablewise: the session cookie is set on the shared parent domain
   (AUTH_COOKIE_DOMAIN=.mellodeals.com). Both apps use the same AUTH_SECRET to read it.
   On localhost no domain is needed: cookies are shared across ports. */
const cookieDomain = process.env.AUTH_COOKIE_DOMAIN || undefined;
const secure = process.env.NODE_ENV === "production";
const sessionCookie = cookieDomain
  ? { sessionToken: { name: `${secure ? "__Secure-" : ""}authjs.session-token`, options: { httpOnly: true, sameSite: "lax" as const, path: "/", secure, domain: cookieDomain } } }
  : undefined;

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: DrizzleAdapter(db, { usersTable: users, accountsTable: accounts, sessionsTable: sessions, verificationTokensTable: verificationTokens }),
  session: { strategy: "jwt" },
  ...(sessionCookie ? { cookies: sessionCookie } : {}),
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
    // allow returning to Tablewise after signing in on Scanwise
    redirect({ url, baseUrl }) {
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      if (url.startsWith(baseUrl) || isOurUrl(url)) return url;
      return baseUrl;
    },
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
