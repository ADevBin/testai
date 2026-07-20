// src/modules/premium/constants.ts

// ─── Free tier limits ────────────────────────────────────────────────────────
export const MAX_FREE_MEETINGS = 3;       // meetings allowed on free trial
export const MAX_FREE_AGENTS = 2;         // agents allowed on free trial
export const FREE_TRIAL_RESET_DAYS = 3;  // free trial resets every 3 days

// ─── Meeting duration limits (in seconds) ───────────────────────────────────
export const FREE_MEETING_DURATION_SECONDS = 5 * 60;  // 5 minutes
export const PRO_MEETING_DURATION_SECONDS = 20 * 60;  // 10 minutes

// ─── Pro tier limits ─────────────────────────────────────────────────────────
export const MAX_PRO_MEETINGS = 60;
export const MAX_PRO_AGENTS = 15;

// ─── Agent join delay (seconds) ──────────────────────────────────────────────
export const AGENT_JOIN_DELAY_SECONDS = 15; // realistic delay before agent joins

// ─── Pricing ──────────────────────────────────────────────────────────────
// SECURITY: this is the ONLY place the Pro plan price is allowed to come
// from on the server. Never trust a price/amount submitted by the client —
// payment/initiate and payment/verify must always use this constant, not
// whatever a request body claims the amount is. Otherwise anyone can call
// the initiate API directly with a lower amount and get Pro access for
// whatever they actually paid.
export const PRO_PLAN_PRICE_NPR = 99;