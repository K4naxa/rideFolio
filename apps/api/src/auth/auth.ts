import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { admin } from "better-auth/plugins";
import { EmailService } from "src/email/email.service";

import { prisma } from "src/lib/prisma";
import Redis from "ioredis";
import { redisStorage } from "@better-auth/redis-storage";
import { InternalServerErrorException } from "@nestjs/common";

if (!process.env.REDIS_URL) {
  throw new Error("REDIS_URL is required");
}
const redis = new Redis(process.env.REDIS_URL);

export const createAuth = (emailService: EmailService) => {
  return betterAuth({
    database: prismaAdapter(prisma, {
      provider: "postgresql",
    }),
    advanced: {
      ipAddress: {
        ipAddressHeaders: ["cf-connecting-ip"],
      },
    },
    secondaryStorage: redisStorage({ client: redis }),
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      requireEmailVerification: true,
      minPasswordLength: 8,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, token }) => {
        const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
        const resetUrl = new URL("/reset-password", frontendUrl);
        resetUrl.searchParams.set("token", token);
        await emailService.sendPasswordResetEmail({
          userEmail: user.email,
          url: resetUrl.toString(),
        });
      },
    },
    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID || "",
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      },
    },
    user: {
      fields: {
        image: "externalImage",
      },
      additionalFields: {
        planId: {
          type: "string",
          input: false,
          required: false,
        },
        onboardingCompleted: {
          type: "boolean",
          required: false,
        },
        lastActiveAt: {
          type: "date",
          input: false,
          required: false,
        },
      },

      changeEmail: {
        enabled: true,
      },
      deleteUser: {
        enabled: true,
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) => {
        // Better Auth's /verify-email handler 302s to whatever ?callbackURL= is in the link.
        // The browser resolves it against the backend origin, so relative paths land on :3001.
        // Force an absolute frontend URL so the user ends up on the SPA's /onboarding.
        const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
        const verifyUrl = new URL(url);
        verifyUrl.searchParams.set("callbackURL", `${frontendUrl}`);
        await emailService.sendEmailVerification({
          userEmail: user.email,
          url: verifyUrl.toString(),
        });
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            try {
              console.log("New user signed up: ", user.email);

              // Fetch FREE subscription plan
              const freePlan = await prisma.subscriptionPlan.findUnique({
                where: { code: "FREE" },
              });
              if (!freePlan) {
                throw new InternalServerErrorException("FREE subscription plan not found in database");
              }

              return {
                data: {
                  ...user,
                  planId: freePlan.id,
                },
              };
            } catch (error) {
              console.error("❌ Error assigning FREE subscription plan to new user:", error);
              throw new Error("something went wrong", { cause: error });
            }
          },
        },
      },
    },
    plugins: [
      admin(),
      // emailOTP({
      //   // Replace link-based email verification with OTP-based flow
      //   overrideDefaultEmailVerification: true,
      //   otpLength: 6,
      //   expiresIn: 600, // 10 minutes
      //   sendVerificationOTP: async ({ email, otp, type }) => {
      //     if (type === 'email-verification') {
      //       await emailService.sendOtpVerificationEmail({ userEmail: email, otp });
      //     }
      //   },
      // }),
    ],

    session: {
      cookieCache: {
        enabled: false,
      },
    },
    logger: {
      level: "info",
      disabled: false,
    },
    onAPIError: {
      throw: true,
      onError: (error) => {
        // Custom error handling
        console.error("Auth error:", error);
      },
      errorURL: "/auth/error",
    },

    baseURL: process.env.BACKEND_URL || "http://localhost:3001",
    trustedOrigins:
      process.env.NODE_ENV === "development" ? ["*"] : [process.env.FRONTEND_URL || "http://localhost:5173"], // Allow all origins in development
    basePath: "/api/auth",
    appName: "RideFolio",
  });
};
