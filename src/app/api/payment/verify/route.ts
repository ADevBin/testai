// src/app/api/payment/verify/route.ts
import { db } from "@/db";
import { subscriptions } from "@/db/schema";
import { nanoid } from "nanoid";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const method = searchParams.get("method");
  const userId = searchParams.get("userId");
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL!;

  if (!method || !userId) {
    return NextResponse.redirect(`${baseUrl}/upgrade?error=missing_params`);
  }

  try {
    // ─── eSewa verification ────────────────────────────────────────────────
    if (method === "esewa") {
      // eSewa appends ?data=<base64-encoded-json> to the success_url
      const encodedData = searchParams.get("data");
      if (!encodedData) {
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

      // Verify with eSewa status API
      const verifyUrl =
        `${process.env.NEXT_PUBLIC_ESEWA_BASE_URL}/api/epay/transaction/status/` +
        `?product_code=${process.env.NEXT_PUBLIC_ESEWA_MERCHANT_CODE}` +
        `&total_amount=${decoded.total_amount}` +
        `&transaction_uuid=${decoded.transaction_uuid}`;

      const verifyRes = await fetch(verifyUrl);
      const verifyData = await verifyRes.json();

      if (verifyData.status !== "COMPLETE") {
        return NextResponse.redirect(
          `${baseUrl}/upgrade?error=esewa_not_complete`,
        );
      }

      // Save subscription (30 days)
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);

      await db.insert(subscriptions).values({
        id: nanoid(),
        userId,
        plan: "pro",
        paymentMethod: "esewa",
        transactionId: decoded.transaction_uuid,
        amount: Math.round(parseFloat(decoded.total_amount)),
        status: "active",
        expiresAt,
      });

      return NextResponse.redirect(`${baseUrl}/upgrade/success?method=esewa`);
    }

    // ─── Khalti verification ───────────────────────────────────────────────
    if (method === "khalti") {
      // Khalti appends ?pidx=<token>&status=Completed&... to return_url
      const pidx = searchParams.get("pidx");
      const status = searchParams.get("status");

      if (!pidx) {
        return NextResponse.redirect(`${baseUrl}/upgrade?error=khalti_no_pidx`);
      }

      if (status !== "Completed") {
        return NextResponse.redirect(
          `${baseUrl}/upgrade?error=khalti_not_completed`,
        );
      }

      // Verify with Khalti lookup API
      const khaltiBaseUrl = process.env.NEXT_PUBLIC_KHALTI_BASE_URL!;
      const verifyRes = await fetch(
        `${khaltiBaseUrl}/api/v2/epayment/lookup/`,
        {
          method: "POST",
          headers: {
            Authorization: `Key ${process.env.NEXT_PUBLIC_KHALTI_SECRET_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ pidx }),
        },
      );

      const verifyData = await verifyRes.json();

      if (verifyData.status !== "Completed") {
        return NextResponse.redirect(
          `${baseUrl}/upgrade?error=khalti_verify_failed`,
        );
      }

      // Save subscription (30 days)
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);

      await db.insert(subscriptions).values({
        id: nanoid(),
        userId,
        plan: "pro",
        paymentMethod: "khalti",
        transactionId: pidx,
        amount: Math.round(verifyData.total_amount / 100), // paisa → NPR
        status: "active",
        expiresAt,
      });

      return NextResponse.redirect(`${baseUrl}/upgrade/success?method=khalti`);
    }

    return NextResponse.redirect(`${baseUrl}/upgrade?error=invalid_method`);
  } catch (err) {
    console.error("Payment verify error:", err);
    return NextResponse.redirect(`${baseUrl}/upgrade?error=server_error`);
  }
}
