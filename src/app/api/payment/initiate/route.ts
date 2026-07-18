// src/app/api/payment/initiate/route.ts
import { generateEsewaSignature } from "@/lib/generate-esewa-signature";
import { NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { method, amount, productName, userId } = body;

    if (!method || !amount || !productName || !userId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL!;

    // ─── eSewa ──────────────────────────────────────────────────────────────
    if (method === "esewa") {
      // STEP 1 FIX: embed userId into transaction_uuid so it survives
      // eSewa's redirect even if query params get stripped/overwritten
      //const transactionUuid = `${userId}-${Date.now()}-${uuidv4()}`;
      const transactionUuid = `${Date.now()}-${uuidv4()}.${userId}`;
      const productCode = process.env.NEXT_PUBLIC_ESEWA_MERCHANT_CODE!;
      const secretKey = process.env.NEXT_PUBLIC_ESEWA_SECRET_KEY!;

      // STEP 2 FIX: use a consistent string representation for total_amount
      // in both the signature AND the submitted form fields
      const totalAmountStr = Number(amount).toString();

      const signatureString = `total_amount=${totalAmountStr},transaction_uuid=${transactionUuid},product_code=${productCode}`;
      const signature = generateEsewaSignature(secretKey, signatureString);

      const esewaConfig = {
        amount: totalAmountStr,
        tax_amount: "0",
        total_amount: totalAmountStr,
        transaction_uuid: transactionUuid,
        product_code: productCode,
        product_service_charge: "0",
        product_delivery_charge: "0",
        success_url: `${baseUrl}/api/payment/verify?method=esewa`,
        failure_url: `${baseUrl}/upgrade?error=payment_failed`,
        signed_field_names: "total_amount,transaction_uuid,product_code",
        signature,
      };

      return NextResponse.json({ esewaConfig });
    }

    // ─── Khalti ─────────────────────────────────────────────────────────────
    if (method === "khalti") {
      const purchaseOrderId = `sambadai-${userId}-${Date.now()}`;

      const khaltiBody = {
        return_url: `${baseUrl}/api/payment/verify?method=khalti&userId=${userId}`,
        website_url: baseUrl,
        amount: Math.round(parseFloat(amount) * 100),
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