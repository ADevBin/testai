// src/app/(dashboard)/upgrade/success/page.tsx
import { Button } from "@/components/ui/button";
import { CheckCircle } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

function SuccessContent() {
    return (
        <div className="min-h-screen flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-white rounded-2xl border p-8 flex flex-col items-center gap-6 text-center shadow-sm">
                <CheckCircle className="w-16 h-16 text-green-500" />
                <div>
                    <h1 className="text-2xl font-bold text-green-700 mb-2">
                        Payment Successful!
                    </h1>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                        Your Sambad.AI Pro plan is now active. You have unlimited meetings
                        and agents for the next 30 days.
                    </p>
                </div>
                <Button asChild className="w-full" size="lg">
                    <Link href="/">Go to Dashboard</Link>
                </Button>
            </div>
        </div>
    );
}

export default function PaymentSuccessPage() {
    return (
        <Suspense fallback={<div className="flex items-center justify-center min-h-screen">Loading…</div>}>
            <SuccessContent />
        </Suspense>
    );
}