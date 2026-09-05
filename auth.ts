import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validations/auth";
 
export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: {
    // JWT sessions (NOT database sessions as originally planned).
    // Reason: our middleware.ts runs in Next.js Edge Runtime, and Prisma
    // cannot execute there. Database-session strategy requires a Prisma
    // call on every request (even in middleware) to validate the session,
    // which crashes with "PrismaClient is not configured to run in Edge
    // Runtime". JWT sessions are verified by signature (AUTH_SECRET) only,
    // no DB call needed, so they work in Edge Runtime.
    // Trade-off: instant server-side session revocation (e.g. "logout all
    // devices") is no longer as simple - it would need a token-blacklist
    // table checked in Node-runtime routes, not in middleware. Fine for
    // MVP; revisit if that feature becomes a priority.
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days rolling, per locked design
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }),
    Credentials({
      credentials: {
        email: {},
        password: {},
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;
 
        const { email, password } = parsed.data;
 
        const user = await prisma.user.findUnique({ where: { email } });
 
        // Deliberately generic failure (no "user not found" vs "wrong
        // password" distinction) to avoid email-enumeration, per our
        // locked security design.
        if (!user || !user.passwordHash) return null;
 
        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) return null;
 
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.avatarUrl,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      // On sign-in, `user` is available - stamp their id onto the token.
      // On later requests, only `token` is available (this is what makes
      // it Edge-Runtime-safe: no DB lookup needed here).
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
});