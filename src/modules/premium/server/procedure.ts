// src/modules/premium/server/procedure.ts
import { db } from "@/db";
import { agents, meetings } from "@/db/schema";
import { polarClient } from "@/lib/polar";
import {
  FREE_TRIAL_RESET_DAYS,
  MAX_FREE_AGENTS,
  MAX_FREE_MEETINGS,
  MAX_PRO_AGENTS,
  MAX_PRO_MEETINGS,
} from "@/modules/premium/constants";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";
import { and, count, eq, gte } from "drizzle-orm";

export const premiumRouter = createTRPCRouter({
  getCurrentSubscription: protectedProcedure.query(async ({ ctx }) => {
    const customer = await polarClient.customers.getStateExternal({
      externalId: ctx.auth.user.id,
    });

    const subscription = customer.activeSubscriptions[0];
    if (!subscription) return null;

    const product = await polarClient.products.get({
      id: subscription.productId,
    });

    // Attach expiry info to the product object
    return {
      ...product,
      expiresAt: subscription.expiresAt,
      daysRemaining: subscription.daysRemaining,
      paymentMethod: subscription.paymentMethod,
    };
  }),

  getProducts: protectedProcedure.query(async () => {
    const products = await polarClient.products.list({
      isArchived: false,
      isRecurring: true,
      sorting: ["price_amount"],
    });
    return products.result.items;
  }),

  getFreeUsage: protectedProcedure.query(async ({ ctx }) => {
    const customer = await polarClient.customers.getStateExternal({
      externalId: ctx.auth.user.id,
    });

    const subscription = customer.activeSubscriptions[0];
    if (subscription) return null; // pro user, no limits

    // Free trial resets every FREE_TRIAL_RESET_DAYS days
    // Count only meetings/agents created within the current window
    const windowStart = new Date();
    windowStart.setDate(windowStart.getDate() - FREE_TRIAL_RESET_DAYS);

    const [userMeetings] = await db
      .select({ count: count(meetings.id) })
      .from(meetings)
      .where(
        and(
          eq(meetings.userId, ctx.auth.user.id),
          gte(meetings.createdAt, windowStart)
        )
      );

    const [userAgents] = await db
      .select({ count: count(agents.id) })
      .from(agents)
      .where(
        and(
          eq(agents.userId, ctx.auth.user.id),
          gte(agents.createdAt, windowStart)
        )
      );

    // Calculate when the current window resets
    // Find the oldest item in the window to determine reset time
    const nextResetDate = new Date();
    nextResetDate.setDate(nextResetDate.getDate() + FREE_TRIAL_RESET_DAYS);

    return {
      meetingCount: userMeetings.count,
      agentCount: userAgents.count,
      maxMeetings: MAX_FREE_MEETINGS,
      maxAgents: MAX_FREE_AGENTS,
      resetDays: FREE_TRIAL_RESET_DAYS,
      nextResetDate: nextResetDate.toISOString(),
    };
  }),

  

  getProUsage: protectedProcedure.query(async ({ ctx }) => {
    const customer = await polarClient.customers.getStateExternal({
      externalId: ctx.auth.user.id,
    });

    const subscription = customer.activeSubscriptions[0];
    if (!subscription) return null; // free user, no pro usage to show

    // Pro usage counts ALL meetings/agents (no rolling window, no reset)
    const [userMeetings] = await db
      .select({ count: count(meetings.id) })
      .from(meetings)
      .where(eq(meetings.userId, ctx.auth.user.id));

    const [userAgents] = await db
      .select({ count: count(agents.id) })
      .from(agents)
      .where(eq(agents.userId, ctx.auth.user.id));

    return {
      meetingCount: userMeetings.count,
      agentCount: userAgents.count,
      maxMeetings: MAX_PRO_MEETINGS,
      maxAgents: MAX_PRO_AGENTS,
      expiresAt: subscription.expiresAt,
      daysRemaining: subscription.daysRemaining,
    };
  }),
});