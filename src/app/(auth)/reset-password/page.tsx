// src/app/(auth)/reset-password/page.tsx
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircleIcon, OctagonAlertIcon } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
    Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";

const formSchema = z
    .object({
        password: z
            .string()
            .min(8, { message: "Password must be at least 8 characters" })
            .regex(/[A-Z]/, { message: "Must contain at least one uppercase letter" })
            .regex(/[0-9]/, { message: "Must contain at least one number" }),
        confirmPassword: z.string().min(1, { message: "Please confirm password" }),
    })
    .refine((data) => data.password === data.confirmPassword, {
        message: "Passwords do not match",
        path: ["confirmPassword"],
    });

const ResetPasswordForm = () => {
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);
    const [pending, setPending] = useState(false);

    const router = useRouter();
    const searchParams = useSearchParams();
    const token = searchParams.get("token");

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: { password: "", confirmPassword: "" },
    });

    const onSubmit = async (data: z.infer<typeof formSchema>) => {
        if (!token) {
            setError("Invalid reset link. Please request a new one.");
            return;
        }
        setError(null);
        setPending(true);
        try {
            await authClient.resetPassword({ newPassword: data.password, token });
            setSuccess(true);
            setTimeout(() => router.push("/sign-in?verified=true"), 2000);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Reset failed. The link may have expired.";
            setError(message);
        } finally {
            setPending(false);
        }
    };

    if (!token) {
        return (
            <div className="p-8 text-center">
                <p className="text-muted-foreground">Invalid reset link.</p>
                <Link href="/forgot-password" className="underline underline-offset-4 text-sm">
                    Request a new one
                </Link>
            </div>
        );
    }

    return (
        <Card className="overflow-hidden p-0">
            <CardContent className="p-0">
                <div className="p-6 md:p-8">
                    <div className="flex flex-col gap-6">
                        <div className="flex flex-col items-center text-center">
                            <h1 className="text-2xl font-bold">Set new password</h1>
                            <p className="text-muted-foreground text-sm">
                                Choose a strong password for your account
                            </p>
                        </div>

                        {success && (
                            <Alert className="bg-green-50 border-green-200">
                                <CheckCircleIcon className="h-4 w-4 text-green-600" />
                                <AlertTitle className="text-green-800">Password reset! Redirecting to sign in…</AlertTitle>
                            </Alert>
                        )}

                        {!success && (
                            <Form {...form}>
                                <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
                                    <FormField
                                        control={form.control}
                                        name="password"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>New Password</FormLabel>
                                                <FormControl>
                                                    <Input type="password" placeholder="Min 8 chars, 1 uppercase, 1 number" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="confirmPassword"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Confirm Password</FormLabel>
                                                <FormControl>
                                                    <Input type="password" placeholder="Confirm your password" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    {!!error && (
                                        <Alert className="bg-destructive/10 border-none">
                                            <OctagonAlertIcon className="h-4 w-4 text-destructive" />
                                            <AlertTitle>{error}</AlertTitle>
                                        </Alert>
                                    )}
                                    <Button type="submit" disabled={pending} className="w-full">
                                        {pending ? "Resetting..." : "Reset Password"}
                                    </Button>
                                </form>
                            </Form>
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

export default function ResetPasswordPage() {
    return (
        <Suspense fallback={null}>
            <ResetPasswordForm />
        </Suspense>
    );
}