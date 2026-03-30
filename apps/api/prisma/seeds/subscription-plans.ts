import { Prisma } from 'prisma/generated/client';

export async function seedSubscriptionPlans(tx: Prisma.TransactionClient): Promise<void> {
  console.log('🌱 Seeding subscription plans...');

  const GB = 1024 * 1024 * 1024;

  const SUBSCRIPTION_PLANS: Prisma.SubscriptionPlanCreateInput[] = [
    {
      code: 'FREE',
      nameKey: 'subscription.plans.free', // Future i18n
      name: 'Free', // Display now
      tagline: 'Get started with basic tracking',
      displayOrder: 0,
      isPublic: true,
      isActive: true,
      isRecommended: false,

      priceCents: 0,
      currency: 'EUR',
      interval: 'MONTH',
      ctaText: 'Start Free',

      fileUploadAllowed: false,
      maxStorageBytes: 0,
      maxVehicles: 1,

      features: [
        {
          key: 'unlimited_logs',
          nameKey: 'subscription.features.unlimited_logs', // Future i18n
          name: 'Unlimited logs', // Display now
          type: 'boolean',
          included: true,
        },
        {
          key: 'vehicle_limit',
          nameKey: 'subscription.features.vehicle_limit',
          name: 'Vehicle limit',
          type: 'limit',
          value: '1',
        },
        {
          key: 'file_uploads',
          nameKey: 'subscription.features.file_uploads',
          name: 'File uploads',
          type: 'boolean',
          included: false,
        },
        {
          key: 'file_storage',
          nameKey: 'subscription.features.file_storage',
          name: 'File storage',
          type: 'limit',
          value: 'None',
        },
      ],

      primaryColor: '#d4a373',
      accentColor: '#a87c5a',
    },
    {
      code: 'STARTER',
      nameKey: 'subscription.plans.starter',
      name: 'Starter',
      tagline: 'Perfect for casual vehicle owners',
      displayOrder: 10,
      isPublic: true,
      isActive: true,
      isRecommended: true,
      badge: 'Most Popular',
      badgeColor: '#22c55e',

      priceCents: 299,
      currency: 'EUR',
      interval: 'MONTH',
      ctaText: 'Get Started',

      fileUploadAllowed: true,
      maxStorageBytes: 5 * GB,
      maxVehicles: 3,

      features: [
        {
          key: 'everything_free',
          nameKey: 'subscription.features.everything_free',
          name: 'Everything in Free, plus:',
          type: 'text',
          value: 'Everything in Free, plus:',
        },
        {
          key: 'file_uploads',
          nameKey: 'subscription.features.file_uploads',
          name: 'File uploads',
          type: 'boolean',
          included: true,
          highlight: true,
        },
        {
          key: 'file_storage',
          nameKey: 'subscription.features.file_storage',
          name: 'File storage',
          type: 'limit',
          value: '5GB',
          highlight: true,
        },
        {
          key: 'vehicle_limit',
          nameKey: 'subscription.features.vehicle_limit',
          name: 'Vehicles',
          type: 'limit',
          value: '3',
        },
        {
          key: 'receipt_photos',
          nameKey: 'subscription.features.receipt_photos',
          name: 'Receipt & photo uploads',
          type: 'boolean',
          included: true,
        },
        {
          key: 'private_docs',
          nameKey: 'subscription.features.private_docs',
          name: 'Private vehicle documents',
          type: 'boolean',
          included: true,
        },
      ],

      primaryColor: '#d4a373',
      accentColor: '#a87c5a',
    },
    {
      code: 'PRO',
      nameKey: 'subscription.plans.pro',
      name: 'Pro',
      tagline: 'For enthusiasts with multiple vehicles',
      displayOrder: 20,
      isPublic: true,
      isActive: true,
      isRecommended: false,
      badge: 'Best Value',
      badgeColor: '#3b82f6',

      priceCents: 599,
      currency: 'EUR',
      interval: 'MONTH',
      ctaText: 'Go Pro',

      fileUploadAllowed: true,
      maxStorageBytes: 100 * GB,
      maxVehicles: 10,

      features: [
        {
          key: 'everything_starter',
          nameKey: 'subscription.features.everything_starter',
          name: 'Everything in Starter, plus:',
          type: 'text',
          value: 'Everything in Starter, plus:',
        },
        {
          key: 'file_storage',
          nameKey: 'subscription.features.file_storage',
          name: 'File storage',
          type: 'limit',
          value: '100GB',
          highlight: true,
        },
        {
          key: 'vehicle_limit',
          nameKey: 'subscription.features.vehicle_limit',
          name: 'Vehicles',
          type: 'limit',
          value: '10',
          highlight: true,
        },
        {
          key: 'priority_support',
          nameKey: 'subscription.features.priority_support',
          name: 'Priority support',
          type: 'boolean',
          included: true,
        },
        {
          key: 'advanced_analytics',
          nameKey: 'subscription.features.advanced_analytics',
          name: 'Advanced analytics',
          type: 'boolean',
          included: true,
        },
      ],

      primaryColor: '#3b82f6',
      accentColor: '#2563eb',
    },
    {
      code: 'UNLIMITED',
      nameKey: 'subscription.plans.unlimited',
      name: 'Unlimited',
      tagline: 'For fleet managers and collectors',
      displayOrder: 30,
      isPublic: true,
      isActive: true,
      isRecommended: false,

      priceCents: 999,
      currency: 'EUR',
      interval: 'MONTH',
      ctaText: 'Go Unlimited',

      fileUploadAllowed: true,
      maxStorageBytes: 240 * GB,
      maxVehicles: -1,

      features: [
        {
          key: 'everything_pro',
          nameKey: 'subscription.features.everything_pro',
          name: 'Everything in Pro, plus:',
          type: 'text',
          value: 'Everything in Pro, plus:',
        },
        {
          key: 'file_storage',
          nameKey: 'subscription.features.file_storage',
          name: 'File storage',
          type: 'limit',
          value: '240GB',
          highlight: true,
        },
        {
          key: 'vehicle_limit',
          nameKey: 'subscription.features.vehicle_limit',
          name: 'Vehicles',
          type: 'limit',
          value: 'Unlimited',
          highlight: true,
        },
        {
          key: 'api_access',
          nameKey: 'subscription.features.api_access',
          name: 'API access',
          type: 'boolean',
          included: true,
        },
        {
          key: 'dedicated_support',
          nameKey: 'subscription.features.dedicated_support',
          name: 'Dedicated support',
          type: 'boolean',
          included: true,
        },
        {
          key: 'custom_branding',
          nameKey: 'subscription.features.custom_branding',
          name: 'Custom branding',
          type: 'boolean',
          included: true,
        },
      ],

      primaryColor: '#8b5cf6',
      accentColor: '#7c3aed',
    },
    {
      code: 'ADMIN',
      nameKey: 'subscription.plans.admin',
      name: 'Admin',
      tagline: 'Internal use only',
      displayOrder: 999,
      isPublic: false,
      isActive: true,
      isRecommended: false,

      priceCents: 0,
      currency: 'EUR',
      interval: 'MONTH',
      ctaText: 'Internal',

      fileUploadAllowed: true,
      maxStorageBytes: -1,
      maxVehicles: -1,

      features: [],

      primaryColor: '#64748b',
      accentColor: '#475569',
    },
  ];

  for (const plan of SUBSCRIPTION_PLANS) {
    await tx.subscriptionPlan.upsert({
      where: { code: plan.code },
      create: plan,
      update: plan,
    });
  }

  console.log('✅ subscription plans seeded');
}
