// src/lib/polar.ts
import { db } from "@/db";
import { subscriptions } from "@/db/schema";
import {
  FREE_MEETING_DURATION_SECONDS,
  FREE_TRIAL_RESET_DAYS,
  MAX_FREE_AGENTS,
  MAX_FREE_MEETINGS,
  MAX_PRO_AGENTS,
  MAX_PRO_MEETINGS,
  PRO_MEETING_DURATION_SECONDS,
} from "@/modules/premium/constants";
import { and, eq, gt } from "drizzle-orm";

// ─── internal helper ─────────────────────────────────────────────────────────
export async function getActiveSubscription(userId: string) {
  const [sub] = await db
    .select()
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.userId, userId),
        eq(subscriptions.status, "active"),
        gt(subscriptions.expiresAt, new Date())
      )
    )
    .limit(1);
  return sub ?? null;
}

// ─── PRO product definition ──────────────────────────────────────────────────
const PRO_PRODUCT = {
  id: "pro",
  name: "Pro Plan",
  description: "More meetings, more agents, longer call time",
  prices: [{ amountType: "fixed" as const, priceAmount: 99900 }],
  benefits: [
    { description: `Up to ${MAX_PRO_MEETINGS} meetings` },
    { description: `Up to ${MAX_PRO_AGENTS} agents` },
    { description: `Up to ${PRO_MEETING_DURATION_SECONDS / 60} min per meeting` },
    { description: "Priority support" },
  ],
  recurringInterval: "month",
  metadata: { variant: "highlighted", badge: "Popular" },
};

// ─── FREE product definition ─────────────────────────────────────────────────
const FREE_PRODUCT = {
  id: "free",
  name: "Free Trial",
  description: `Resets every ${FREE_TRIAL_RESET_DAYS} days`,
  prices: [{ amountType: "fixed" as const, priceAmount: 0 }],
  benefits: [
    { description: `Up to ${MAX_FREE_MEETINGS} meetings` },
    { description: `Up to ${MAX_FREE_AGENTS} agent` },
    { description: `Up to ${FREE_MEETING_DURATION_SECONDS / 60} min per meeting` },
  ],
  recurringInterval: null,
  metadata: { variant: "default", badge: null },
};

// ─── polarClient shim ─────────────────────────────────────────────────────────
export const polarClient = {
  customers: {
    getStateExternal: async ({ externalId }: { externalId: string }) => {
      const sub = await getActiveSubscription(externalId);

      if (!sub) {
        return { activeSubscriptions: [] };
      }

      const now = new Date();
      const msLeft = sub.expiresAt.getTime() - now.getTime();
      const daysRemaining = Math.max(0, Math.ceil(msLeft / (1000 * 60 * 60 * 24)));

      return {
        activeSubscriptions: [{
          productId: "pro",
          id: sub.id,
          expiresAt: sub.expiresAt.toISOString(),
          daysRemaining,
          paymentMethod: sub.paymentMethod,
        }],
      };
    },
  },
  products: {
    get: async (_args: { id: string }) => {
      return PRO_PRODUCT;
    },
    list: async (_args: {
      isArchived?: boolean;
      isRecurring?: boolean;
      sorting?: string[];
    }) => {
      return {
        result: {
          items: [FREE_PRODUCT, PRO_PRODUCT],
        },
      };
    },
  },
};