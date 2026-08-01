import type { NextAuthConfig } from "next-auth";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import type { StaffRole } from "@/lib/staff-roles";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email?: string | null;
      name?: string | null;
      hostelId?: string | null;
      role?: StaffRole | null;
    };
  }

  interface User {
    hostelId?: string | null;
    role?: StaffRole | null;
  }
}

async function loadPrimaryMembership(userId: string) {
  return prisma.staffMembership.findFirst({
    where: { userId, status: "active" },
    orderBy: { createdAt: "asc" },
  });
}

const authConfig = {
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  pages: {
    signIn: "/staff/sign-in",
  },
  providers: [
    Credentials({
      id: "credentials",
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = String(credentials?.email ?? "")
          .trim()
          .toLowerCase();
        const password = String(credentials?.password ?? "");
        if (!email || !password) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user?.passwordHash) return null;

        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) return null;

        const membership = await loadPrimaryMembership(user.id);
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          hostelId: membership?.hostelId ?? null,
          role: (membership?.role as StaffRole | undefined) ?? null,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.hostelId = user.hostelId ?? null;
        token.role = user.role ?? null;
      } else if (token.sub && (token.hostelId == null || token.role == null)) {
        const membership = await loadPrimaryMembership(token.sub);
        token.hostelId = membership?.hostelId ?? null;
        token.role = membership?.role ?? null;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.hostelId =
          (token.hostelId as string | null | undefined) ?? null;
        session.user.role =
          (token.role as StaffRole | null | undefined) ?? null;
      }
      return session;
    },
  },
  trustHost: true,
} satisfies NextAuthConfig;

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);
