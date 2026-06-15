// src/modules/premium/ui/components/payment-modal.tsx
"use client";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { useState } from "react";

interface Props {
    userId: string;
    onClose: () => void;
}

// Change this to your actual plan price in NPR
const PLAN_AMOUNT = "999";
const PRODUCT_NAME = "Sambad.AI Pro Plan";

export const PaymentModal = ({ userId, onClose }: Props) => {
    const [loading, setLoading] = useState<"esewa" | "khalti" | null>(null);
    const [error, setError] = useState<string | null>(null);

    // ─── eSewa payment ────────────────────────────────────────────────────────
    const handleEsewa = async () => {
        setLoading("esewa");
        setError(null);
        try {
            const res = await fetch("/api/payment/initiate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    method: "esewa",
                    amount: PLAN_AMOUNT,
                    productName: PRODUCT_NAME,
                    userId,
                }),
            });
            const data = await res.json();
            if (!data.esewaConfig) throw new Error("No eSewa config received");

            const form = document.createElement("form");
            form.method = "POST";
            form.action = process.env.NODE_ENV === "production"
                ? "https://epay.esewa.com.np/api/epay/main/v2/form"
                : "https://rc.esewa.com.np/api/epay/main/v2/form";

            // eSewa requires EXACTLY these fields in this order
            const fields = [
                ["amount", data.esewaConfig.amount],
                ["tax_amount", data.esewaConfig.tax_amount],
                ["total_amount", data.esewaConfig.total_amount],
                ["transaction_uuid", data.esewaConfig.transaction_uuid],
                ["product_code", data.esewaConfig.product_code],
                ["product_service_charge", data.esewaConfig.product_service_charge],
                ["product_delivery_charge", data.esewaConfig.product_delivery_charge],
                ["success_url", data.esewaConfig.success_url],
                ["failure_url", data.esewaConfig.failure_url],
                ["signed_field_names", data.esewaConfig.signed_field_names],
                ["signature", data.esewaConfig.signature],
            ];

            fields.forEach(([key, value]) => {
                const input = document.createElement("input");
                input.type = "hidden";
                input.name = String(key);
                input.value = String(value);
                form.appendChild(input);
            });

            document.body.appendChild(form);
            form.submit();
        } catch (err) {
            console.error("eSewa error:", err);
            setError("eSewa payment failed. Please try again.");
            setLoading(null);
        }
    };

    // ─── Khalti payment ───────────────────────────────────────────────────────
    const handleKhalti = async () => {
        setLoading("khalti");
        setError(null);
        try {
            const res = await fetch("/api/payment/initiate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    method: "khalti",
                    amount: PLAN_AMOUNT,
                    productName: PRODUCT_NAME,
                    userId,
                }),
            });
            const data = await res.json();
            if (!data.khaltiPaymentUrl) throw new Error("No Khalti URL received");
            window.location.href = data.khaltiPaymentUrl;
        } catch (err) {
            console.error("Khalti error:", err);
            setError("Khalti payment failed. Please try again.");
            setLoading(null);
        }
    };

    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent className="max-w-sm">
                <DialogHeader>
                    <DialogTitle>Upgrade to Pro</DialogTitle>
                    <DialogDescription>
                        NPR {PLAN_AMOUNT}/month — unlimited meetings & agents.
                        Choose your payment method:
                    </DialogDescription>
                </DialogHeader>

                {error && (
                    <p className="text-sm text-red-500 bg-red-50 p-3 rounded-md">
                        {error}
                    </p>
                )}

                <div className="flex flex-col gap-3 mt-1">
                    <Button
                        onClick={handleEsewa}
                        disabled={!!loading}
                        className="w-full bg-[#60BB46] hover:bg-[#4ea336] text-white font-semibold h-12 text-base"
                    >
                        {loading === "esewa" ? "Redirecting to eSewa…" : "Pay with eSewa"}
                    </Button>

                    <Button
                        onClick={handleKhalti}
                        disabled={!!loading}
                        className="w-full bg-[#5C2D91] hover:bg-[#4a2175] text-white font-semibold h-12 text-base"
                    >
                        {loading === "khalti" ? "Redirecting to Khalti…" : "Pay with Khalti"}
                    </Button>

                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={!!loading}
                        className="w-full"
                    >
                        Cancel
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};