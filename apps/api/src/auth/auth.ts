import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { admin } from 'better-auth/plugins';
import { EmailService } from 'src/email/email.service';

import { prisma } from 'src/lib/prisma';
import Redis from 'ioredis';
import { redisStorage } from '@better-auth/redis-storage';
import { InternalServerErrorException } from '@nestjs/common';

const redis = new Redis({
  host: process.env.REDIS_HOST ?? 'localhost',
  port: Number(process.env.REDIS_PORT ?? 6379),
});

export const createAuth = (emailService: EmailService) => {
  return betterAuth({
    database: prismaAdapter(prisma, {
      provider: 'postgresql',
    }),
    secondaryStorage: redisStorage({ client: redis }),
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      requireEmailVerification: process.env.NODE_ENV !== 'development',
      minPasswordLength: 8,
      revokeSessionsOnPasswordReset: true,
    },
    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID || '',
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      },
    },
    user: {
      fields: {
        image: 'externalImage',
      },
      additionalFields: {
        planId: {
          type: 'string',
          input: false,
          required: false,
        },
        onboardingCompleted: {
          type: 'boolean',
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
        await emailService.sendEmailVerification({ userEmail: user.email, url });
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            try {
              console.log('New user signed up: ', user.email);

              // Fetch FREE subscription plan
              const freePlan = await prisma.subscriptionPlan.findUnique({ where: { code: 'FREE' } });
              if (!freePlan) {
                throw new InternalServerErrorException('FREE subscription plan not found in database');
              }

              return {
                data: {
                  ...user,
                  planId: freePlan.id,
                },
              };
            } catch (error) {
              console.error('❌ Error assigning FREE subscription plan to new user:', error);
              throw new Error('something went wrong');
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
      level: 'info',
      disabled: false,
    },
    onAPIError: {
      throw: true,
      onError: (error) => {
        // Custom error handling
        console.error('Auth error:', error);
      },
      errorURL: '/auth/error',
    },

    baseURL: process.env.BACKEND_URL || 'http://localhost:3001',
    trustedOrigins:
      process.env.NODE_ENV === 'developoment' ? ['*'] : [process.env.FRONTEND_URL || 'http://localhost:5173'], // Allow all origins in development
    basePath: '/api/auth',
    appName: 'RideFolio',
  });
};
