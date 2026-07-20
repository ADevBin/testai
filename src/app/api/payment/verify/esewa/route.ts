// src/app/api/payment/verify/esewa/route.ts
//
// IMPORTANT: this route is deliberately separate from
// /api/payment/verify (which handles Khalti). eSewa appends its own
// "?data=<payload>" onto whatever success_url you give it WITHOUT
// checking whether that URL already has a "?" in it — unlike Khalti,
// which correctly merges additional params with "&". If eSewa's
// success_url already contains a query string (e.g. "?method=esewa"),
// eSewa produces a URL with two "?" characters
// (".../verify?method=esewa?data=...") which breaks query-string
// parsing entirely. Giving eSewa a bare, query-string-free URL avoids
// this. Do not add search params to this route's success_url.
import { db } from "@/db";
import { esewaPendingPayments, subscriptions } from "@/db/schema";
import { PRO_PLAN_PRICE_NPR } from "@/modules/premium/constants";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL!;

  try {
    const encodedData = searchParams.get("data");
    if (!encodedData) {
      console.error("eSewa verify: no 'data' param on callback URL:", req.url);
      return NextResponse.redirect(`${baseUrl}/upgrade?error=esewa_no_data`);
    }

    let decoded: {
      transaction_uuid: string;
      total_amount: string;
      status: string;
    };
    try {
      decoded = JSON.parse(
        Buffer.from(encodedData, "base64").toString("utf-8"),
      );
    } catch {
      return NextResponse.redirect(
        `${baseUrl}/upgrade?error=esewa_decode_failed`,
      );
    }

    // Look up who this payment belongs to from our own DB — do not
    // trust transaction_uuid to carry a custom-embedded userId, since
    // eSewa only guarantees alphanumeric + hyphen characters survive.
    const [pending] = await db
      .select()
      .from(esewaPendingPayments)
      .where(eq(esewaPendingPayments.transactionUuid, decoded.transaction_uuid))
      .limit(1);

    if (!pending) {
      console.error(
        "No pending eSewa payment found for transaction_uuid:",
        decoded.transaction_uuid,
      );
      return NextResponse.redirect(
        `${baseUrl}/upgrade?error=esewa_unknown_transaction`,
      );
    }

    const userId = pending.userId;

    // ── debug logs ──
    console.log("eSewa decoded callback data:", decoded);
    console.log("eSewa resolved userId (from pending payment):", userId);
    console.log(
      "eSewa base URL used for verification:",
      process.env.NEXT_PUBLIC_ESEWA_BASE_URL,
    );

    // Verify with eSewa status API
    const verifyUrl =
      `${process.env.NEXT_PUBLIC_ESEWA_BASE_URL}/api/epay/transaction/status/` +
      `?product_code=${process.env.ESEWA_MERCHANT_CODE}` +
      `&total_amount=${decoded.total_amount}` +
      `&transaction_uuid=${decoded.transaction_uuid}`;

    console.log("eSewa verify URL:", verifyUrl);

    const verifyRes = await fetch(verifyUrl);

    console.log("eSewa verify response status:", verifyRes.status);

    if (!verifyRes.ok) {
      const errText = await verifyRes.text();
      console.error("eSewa status check failed (non-2xx):", errText);
      return NextResponse.redirect(
        `${baseUrl}/upgrade?error=esewa_status_check_failed`,
      );
    }

    let verifyData: { status: string; total_amount?: string };
    try {
      verifyData = await verifyRes.json();
    } catch {
      console.error(
        "eSewa status response was not valid JSON — this almost always " +
          "means the request hit the wrong eSewa environment (RC/test vs " +
          "live). Check that NEXT_PUBLIC_ESEWA_BASE_URL matches the " +
          "environment the payment form actually posted to.",
      );
      return NextResponse.redirect(
        `${baseUrl}/upgrade?error=esewa_verify_parse_failed`,
      );
    }

    console.log("eSewa verify data:", verifyData);

    if (verifyData.status !== "COMPLETE") {
      console.error(
        `eSewa transaction status was "${verifyData.status}", expected "COMPLETE"`,
      );
      return NextResponse.redirect(
        `${baseUrl}/upgrade?error=esewa_not_complete`,
      );
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    // eSewa formats amounts >= 1000 with thousands separators
    // (e.g. "1,000.0"), which breaks parseFloat if not stripped.
    const cleanAmount = decoded.total_amount.replace(/,/g, "");
    const paidAmount = Math.round(parseFloat(cleanAmount));

    // SECURITY: defense in depth. Even though transaction_uuid can no
    // longer be tampered with client-side, and the amount is no longer
    // client-supplied at initiate time, this final check ensures the
    // amount eSewa actually confirms as charged matches our real price —
    // guarding against any future regression that lets a caller influence
    // the amount before this point.
    if (paidAmount !== PRO_PLAN_PRICE_NPR) {
      console.error(
        `eSewa paid amount (${paidAmount}) does not match expected price ` +
          `(${PRO_PLAN_PRICE_NPR}) for transaction_uuid: ${decoded.transaction_uuid}`,
      );
      return NextResponse.redirect(
        `${baseUrl}/upgrade?error=esewa_amount_mismatch`,
      );
    }

    try {
      await db.insert(subscriptions).values({
        id: nanoid(),
        userId,
        plan: "pro",
        paymentMethod: "esewa",
        transactionId: decoded.transaction_uuid,
        amount: paidAmount,
        status: "active",
        expiresAt,
      });
    } catch (dbErr) {
      console.error("eSewa subscription insert failed:", dbErr);
      return NextResponse.redirect(`${baseUrl}/upgrade?error=esewa_db_failed`);
    }

    console.log("eSewa subscription inserted successfully for userId:", userId);

    // Clean up — this transaction is now resolved.
    await db
      .delete(esewaPendingPayments)
      .where(
        eq(esewaPendingPayments.transactionUuid, decoded.transaction_uuid),
      );

    return NextResponse.redirect(`${baseUrl}/upgrade/success?method=esewa`);
  } catch (err) {
    console.error("eSewa verify error:", err);
    return NextResponse.redirect(`${baseUrl}/upgrade?error=server_error`);
  }
}
