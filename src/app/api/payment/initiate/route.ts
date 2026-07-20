// src/app/api/payment/initiate/route.ts
import { db } from "@/db";
import { esewaPendingPayments } from "@/db/schema";
import { generateEsewaSignature } from "@/lib/generate-esewa-signature";
import { PRO_PLAN_PRICE_NPR } from "@/modules/premium/constants";
import { NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { method, productName, userId } = body;

    if (!method || !productName || !userId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    // SECURITY: the price is NEVER taken from the client. It always comes
    // from the server-side constant. A client-submitted `amount` (if any)
    // is ignored entirely — trusting it would let anyone call this API
    // directly with a lower amount and get Pro access for whatever they
    // actually chose to pay.
    const amount = PRO_PLAN_PRICE_NPR;

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL!;

    // ─── eSewa ──────────────────────────────────────────────────────────────
    if (method === "esewa") {
      // eSewa's docs require transaction_uuid to contain ONLY alphanumeric
      // characters and hyphens. The previous approach embedded userId with
      // a "." separator, which eSewa doesn't accept — it could mangle/strip
      // the value, corrupting the userId we tried to read back later.
      // uuidv4() is alphanumeric + hyphens only, so it's safe as-is.
      const transactionUuid = uuidv4();
      const productCode = process.env.ESEWA_MERCHANT_CODE!;
      const secretKey = process.env.ESEWA_SECRET_KEY!;

      // STEP 2 FIX: use a consistent string representation for total_amount
      // in both the signature AND the submitted form fields
      const totalAmountStr = Number(amount).toString();

      const signatureString = `total_amount=${totalAmountStr},transaction_uuid=${transactionUuid},product_code=${productCode}`;
      const signature = generateEsewaSignature(secretKey, signatureString);

      // eSewa's SANDBOX environment uses two DIFFERENT subdomains:
      //   - form submission:   rc-epay.esewa.com.np
      //   - status/verify API: rc.esewa.com.np
      // (Production uses the same host, epay.esewa.com.np, for both.)
      // NEXT_PUBLIC_ESEWA_BASE_URL is used by verify/route.ts for the
      // status check. NEXT_PUBLIC_ESEWA_GATEWAY_URL is the form-post target.
      // If GATEWAY_URL isn't set, fall back to BASE_URL (correct for
      // production, WRONG for sandbox — so set it explicitly in sandbox).
      const esewaBaseUrl = process.env.NEXT_PUBLIC_ESEWA_BASE_URL!;
      const esewaGatewayUrl =
        process.env.NEXT_PUBLIC_ESEWA_GATEWAY_URL || esewaBaseUrl;

      if (!esewaBaseUrl) {
        console.error("NEXT_PUBLIC_ESEWA_BASE_URL is not set");
        return NextResponse.json(
          { error: "eSewa is not configured (missing base URL)" },
          { status: 500 },
        );
      }
      if (!process.env.NEXT_PUBLIC_ESEWA_GATEWAY_URL) {
        console.warn(
          "NEXT_PUBLIC_ESEWA_GATEWAY_URL is not set — falling back to " +
          "NEXT_PUBLIC_ESEWA_BASE_URL for the form action. In eSewa " +
          "SANDBOX this is almost certainly wrong: the form must post to " +
          "rc-epay.esewa.com.np while status checks go to rc.esewa.com.np. " +
          "Set NEXT_PUBLIC_ESEWA_GATEWAY_URL explicitly.",
        );
      }

      const esewaConfig = {
        amount: totalAmountStr,
        tax_amount: "0",
        total_amount: totalAmountStr,
        transaction_uuid: transactionUuid,
        product_code: productCode,
        product_service_charge: "0",
        product_delivery_charge: "0",
        // NO query string here — eSewa appends "?data=..." blindly onto
        // this URL without checking for an existing "?". Any pre-existing
        // query string (e.g. "?method=esewa") produces a malformed URL
        // like ".../verify?method=esewa?data=..." which breaks parsing.
        success_url: `${baseUrl}/api/payment/verify/esewa`,
        failure_url: `${baseUrl}/upgrade?error=payment_failed`,
        signed_field_names: "total_amount,transaction_uuid,product_code",
        signature,
        // form action — uses the GATEWAY host, not the status-check host
        action: `${esewaGatewayUrl}/api/epay/main/v2/form`,
      };

      // Persist the mapping BEFORE redirecting to eSewa, so the verify
      // callback can reliably look up who this payment belongs to —
      // instead of trying to parse it back out of transaction_uuid.
      await db.insert(esewaPendingPayments).values({
        transactionUuid,
        userId,
        amount: Math.round(Number(totalAmountStr)),
      });

      console.log("eSewa initiate:", {
        esewaGatewayUrl,
        esewaBaseUrl,
        productCode,
        transactionUuid,
        totalAmountStr,
        userId,
      });

      return NextResponse.json({ esewaConfig });
    }

    // ─── Khalti ─────────────────────────────────────────────────────────────
    if (method === "khalti") {
      const purchaseOrderId = `sambadai-${userId}-${Date.now()}`;

      const khaltiBody = {
        return_url: `${baseUrl}/api/payment/verify?method=khalti&userId=${userId}`,
        website_url: baseUrl,
        amount: Math.round(amount * 100),
        purchase_order_id: purchaseOrderId,
        purchase_order_name: productName,
        customer_info: {
          name: "Sambad.AI User",
          email: "user@sambadai.com",
          phone: "9800000000",
        },
      };

      const khaltiBaseUrl = process.env.NEXT_PUBLIC_KHALTI_BASE_URL!;

      // ── debug logs ──
      console.log("Khalti base URL:", khaltiBaseUrl);
      console.log(
        "Khalti key:",
        process.env.KHALTI_SECRET_KEY?.slice(0, 8) + "...", // STEP 3 FIX: renamed env var
      );
      console.log("Khalti body:", JSON.stringify(khaltiBody, null, 2));

      const response = await fetch(
        `${khaltiBaseUrl}/api/v2/epayment/initiate/`,
        {
          method: "POST",
          headers: {
            Authorization: `Key ${process.env.KHALTI_SECRET_KEY}`, // STEP 3 FIX
            "Content-Type": "application/json",
          },
          body: JSON.stringify(khaltiBody),
        },
      );

      console.log("Khalti response status:", response.status);

      if (!response.ok) {
        const err = await response.json();
        console.error("Khalti error response:", JSON.stringify(err, null, 2));
        return NextResponse.json(
          { error: "Khalti initiation failed", details: err },
          { status: 500 },
        );
      }

      const khaltiData = await response.json();
      console.log("Khalti success:", khaltiData);
      return NextResponse.json({ khaltiPaymentUrl: khaltiData.payment_url });
    }

    return NextResponse.json({ error: "Invalid method" }, { status: 400 });
  } catch (err) {
    console.error("Payment initiate error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}