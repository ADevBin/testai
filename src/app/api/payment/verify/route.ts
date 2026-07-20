// src/app/api/payment/verify/route.ts
//
// This route now handles Khalti only. eSewa verification lives at
// /api/payment/verify/esewa (see that route for why it's separate:
// eSewa appends "?data=..." onto success_url without checking for an
// existing "?", so eSewa's success_url must never have a query string).
import { db } from "@/db";
import { subscriptions } from "@/db/schema";
import { nanoid } from "nanoid";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL!;

  try {
    const userId = searchParams.get("userId");
    const pidx = searchParams.get("pidx");
    const status = searchParams.get("status");

    if (!userId) {
      return NextResponse.redirect(`${baseUrl}/upgrade?error=missing_params`);
    }

    if (!pidx) {
      return NextResponse.redirect(`${baseUrl}/upgrade?error=khalti_no_pidx`);
    }

    if (status !== "Completed") {
      return NextResponse.redirect(
        `${baseUrl}/upgrade?error=khalti_not_completed`,
      );
    }

    const khaltiBaseUrl = process.env.NEXT_PUBLIC_KHALTI_BASE_URL!;
    const verifyRes = await fetch(
      `${khaltiBaseUrl}/api/v2/epayment/lookup/`,
      {
        method: "POST",
        headers: {
          Authorization: `Key ${process.env.KHALTI_SECRET_KEY}`,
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

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    await db.insert(subscriptions).values({
      id: nanoid(),
      userId,
      plan: "pro",
      paymentMethod: "khalti",
      transactionId: pidx,
      amount: Math.round(verifyData.total_amount / 100),
      status: "active",
      expiresAt,
    });

    return NextResponse.redirect(`${baseUrl}/upgrade/success?method=khalti`);
  } catch (err) {
    console.error("Payment verify error:", err);
    return NextResponse.redirect(`${baseUrl}/upgrade?error=server_error`);
  }
}