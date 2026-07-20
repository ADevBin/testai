// src/modules/premium/constants.ts

// ─── Free tier limits ────────────────────────────────────────────────────────
export const MAX_FREE_MEETINGS = 3;       // meetings allowed on free trial
export const MAX_FREE_AGENTS = 1;         // agents allowed on free trial
export const FREE_TRIAL_RESET_DAYS = 3;  // free trial resets every 3 days

// ─── Meeting duration limits (in seconds) ───────────────────────────────────
export const FREE_MEETING_DURATION_SECONDS = 5 * 60;  // 5 minutes
export const PRO_MEETING_DURATION_SECONDS = 10 * 60;  // 10 minutes

// ─── Pro tier limits ─────────────────────────────────────────────────────────
export const MAX_PRO_MEETINGS = 60;
export const MAX_PRO_AGENTS = 15;

// ─── Agent join delay (seconds) ──────────────────────────────────────────────
export const AGENT_JOIN_DELAY_SECONDS = 7; // realistic delay before agent joins