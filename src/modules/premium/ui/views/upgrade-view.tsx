// src/modules/premium/ui/views/upgrade-view.tsx
"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { CalendarIcon, RefreshCwIcon, ShieldCheckIcon } from "lucide-react";
import { Suspense, useState } from "react";
import { ErrorBoundary } from "react-error-boundary";

import { ErrorState } from "@/components/error-state";
import { LoadingState } from "@/components/loading-state";
import { authClient } from "@/lib/auth-client";
import { useTRPC } from "@/trpc/client";
import { PaymentModal } from "../components/payment-modal";
import { PricingCard } from "../components/pricing-card";

export const UpgradeViewLoading = () => (
  <LoadingState title="Loading..." description="This may take a few seconds" />
);

export const UpgradeViewError = () => (
  <ErrorState title="Error" description="Please try again later." />
);

// Isolated in its own Suspense/ErrorBoundary so it resolves identically on
// server and client (via useSuspenseQuery, same as the other two queries
// above it), instead of racing with a plain useQuery whose loading state
// can differ between the SSR pass and the client's first paint — that
// mismatch is what was causing the hydration error on hard-redirect
// landings (e.g. after a cancelled/failed payment). A fetch failure here
// only hides the banner (fallback={null}) rather than crashing the page.
const FreeTrialBanner = () => {
  const trpc = useTRPC();
  const { data: freeUsage } = useSuspenseQuery(
    trpc.premium.getFreeUsage.queryOptions()
  );

  if (!freeUsage) return null;

  return (
    <div className="flex items-center gap-2 text-sm bg-amber-50 border border-amber-200 rounded-lg px-4 py-2">
      <RefreshCwIcon className="size-4 text-amber-600" />
      <span className="text-amber-700">
        Free trial resets every {freeUsage.resetDays} days ·{" "}
        {freeUsage.meetingCount}/{freeUsage.maxMeetings} meetings ·{" "}
        {freeUsage.agentCount}/{freeUsage.maxAgents} agent used
      </span>
    </div>
  );
};

export const UpgradeView = () => {
  const trpc = useTRPC();
  const { data: session } = authClient.useSession();
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const { data: products } = useSuspenseQuery(
    trpc.premium.getProducts.queryOptions()
  );

  const { data: currentSubscription } = useSuspenseQuery(
    trpc.premium.getCurrentSubscription.queryOptions()
  );

  const isPremium = !!currentSubscription;

  return (
    <div className="flex-1 px-4 py-4 md:px-8 flex flex-col gap-y-8">
      {showPaymentModal && session?.user?.id && (
        <PaymentModal
          userId={session.user.id}
          onClose={() => setShowPaymentModal(false)}
        />
      )}

      {/* ── Plan status banner ─────────────────────────────────────────── */}
      <div className="mt-4 flex flex-col gap-y-3 items-center text-center">
        <h5 className="font-medium text-2xl md:text-3xl">
          You are on the{" "}
          <span className="font-semibold text-primary">
            {currentSubscription?.name ?? "Free Trial"}
          </span>{" "}
          plan
        </h5>

        {/* Pro plan — show expiry info */}
        {isPremium && currentSubscription?.expiresAt && (
          <div className="flex flex-col items-center gap-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground bg-green-50 border border-green-200 rounded-lg px-4 py-2">
              <ShieldCheckIcon className="size-4 text-green-600" />
              <span className="text-green-700 font-medium">
                Pro active — {currentSubscription.daysRemaining} day
                {currentSubscription.daysRemaining !== 1 ? "s" : ""} remaining
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Expires on{" "}
              {new Date(currentSubscription.expiresAt).toLocaleDateString(
                "en-NP",
                { year: "numeric", month: "long", day: "numeric" }
              )}
              {" · "}
              Paid via{" "}
              <span className="capitalize font-medium">
                {currentSubscription.paymentMethod}
              </span>
            </p>
            <p className="text-xs text-muted-foreground">
              After expiry your account will automatically return to the Free
              Trial plan.
            </p>
          </div>
        )}

        {/* Free trial — show reset info */}
        {!isPremium && (
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <FreeTrialBanner />
            </Suspense>
          </ErrorBoundary>
        )}
      </div>

      {/* ── Pricing cards ──────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col gap-y-6 items-center">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-3xl">
          {products.map((product) => {
            const isCurrentProduct =
              (!isPremium && product.id === "free") ||
              (isPremium && product.id === "pro");

            let buttonText = "Upgrade to Pro";
            let onClick = () => setShowPaymentModal(true);

            if (product.id === "free") {
              buttonText = isPremium ? "Downgrade" : "Current Plan";
              onClick = () => {};
            } else if (isPremium && product.id === "pro") {
              buttonText = "Active Plan";
              onClick = () => {};
            }

            return (
              <PricingCard
                key={product.id}
                buttonText={buttonText}
                onClick={onClick}
                variant={
                  product.metadata.variant === "highlighted"
                    ? "highlighted"
                    : "default"
                }
                title={product.name}
                price={
                  product.prices[0].amountType === "fixed"
                    ? product.prices[0].priceAmount / 100
                    : 0
                }
                description={product.description}
                priceSuffix={
                  product.recurringInterval
                    ? `/${product.recurringInterval}`
                    : ""
                }
                features={product.benefits.map((b) => b.description)}
                badge={product.metadata.badge as string | null}
              />
            );
          })}
        </div>

        {/* Pro plan expiry calendar detail */}
        {isPremium && currentSubscription?.expiresAt && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <CalendarIcon className="size-3" />
            <span>
              Next renewal required by{" "}
              {new Date(currentSubscription.expiresAt).toLocaleDateString(
                "en-NP",
                { weekday: "long", year: "numeric", month: "long", day: "numeric" }
              )}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};