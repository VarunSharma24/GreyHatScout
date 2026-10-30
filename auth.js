import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";

import { prisma } from "./lib/prisma";

const MAX_EMAIL_LENGTH = 254;
const MAX_PASSWORD_LENGTH = 1024;

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,

  providers: [
    Credentials({
      name: "Credentials",

      credentials: {
        email: {
          label: "Email",
          type: "email",
          placeholder: "you@example.com",
        },

        password: {
          label: "Password",
          type: "password",
          placeholder: "••••••••",
        },
      },

      async authorize(credentials) {
        if (
          !credentials ||
          typeof credentials.email !== "string" ||
          typeof credentials.password !== "string"
        ) {
          return null;
        }

        const email = credentials.email.trim().toLowerCase();

        const password = credentials.password;

        if (!email || !password) {
          return null;
        }

        if (
          email.length > MAX_EMAIL_LENGTH ||
          password.length > MAX_PASSWORD_LENGTH
        ) {
          return null;
        }

        try {
          const user = await prisma.user.findUnique({
            where: {
              email,
            },
            select: {
              id: true,
              email: true,
              name: true,
              passwordHash: true,
            },
          });

          if (!user?.passwordHash) {
            return null;
          }

          const passwordValid = await bcrypt.compare(
            password,
            user.passwordHash,
          );

          if (!passwordValid) {
            return null;
          }

          return {
            id: user.id,
            email: user.email,
            name: user.name ?? null,
          };
        } catch (error) {
          console.error(
            "[AUTH] Credentials authorization failed:",
            error instanceof Error
              ? error.message
              : "Unknown authorization error",
          );

          return null;
        }
      },
    }),
  ],

  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },

  pages: {
    signIn: "/login",
  },

  callbacks: {
    async jwt({ token, user, trigger }) {
      if (user?.id) {
        token.sub = user.id;
      }

      if (user?.name) {
        token.name = user.name;
      }

      if (user?.email) {
        token.email = user.email;
      }

      if (trigger === "update" && token.sub) {
        const currentUser = await prisma.user.findUnique({
          where: {
            id: token.sub,
          },
          select: {
            name: true,
          },
        });

        token.name = currentUser?.name ?? null;
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        if (token.sub) {
          session.user.id = token.sub;
        }

        if (typeof token.name === "string") {
          session.user.name = token.name;
        } else if (token.name === null) {
          session.user.name = null;
        }

        if (token.email) {
          session.user.email = token.email;
        }
      }

      return session;
    },
  },

  secret: process.env.AUTH_SECRET,
});
