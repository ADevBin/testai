// src/lib/auth.ts
import { db } from "@/db";
import * as schema from "@/db/schema";
import { sendPasswordResetEmail, sendVerificationEmail } from "@/lib/email";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

export const auth = betterAuth({
  socialProviders: {
    github: {
      clientId: process.env.GITHUB_CLIENT_ID as string,
      clientSecret: process.env.GITHUB_CLIENT_SECRET as string,
    },
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { ...schema },
  }),
  emailAndPassword: {
    enabled: true,
    // Block login until email is verified
    requireEmailVerification: true,
    // Notify existing user when someone tries to register with their email
    // (prevents silent failure — user knows their email is already registered)
onExistingUserSignUp: async ({ user }: { user: { email: string; name: string; id: string } }) => {
  console.log(
    `[Auth] Sign-up attempted with existing email: ${user.email}`
  );
},
    // Password reset
    sendResetPassword: async ({ user, url }) => {
      void sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        url,
      });
    },
    // Token expires in 1 hour (3600 seconds) — security best practice
    resetPasswordTokenExpiresIn: 3600,
    // Revoke all sessions when password is reset
    revokeSessionsOnPasswordReset: true,
  },
  // Email verification
  emailVerification: {
    sendVerificationEmail: async ({ user, url }) => {
      // Fire and forget — do NOT await (prevents timing attacks)
      void sendVerificationEmail({
        to: user.email,
        name: user.name,
        url,
      });
    },
    // Redirect here after clicking the link in email
    autoSignInAfterVerification: true,
  },
});