// src/app/(auth)/forgot-password/page.tsx
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheckIcon, OctagonAlertIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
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

const formSchema = z.object({
    email: z.string().email({ message: "Invalid email address" }),
});

export default function ForgotPasswordPage() {
    const [sent, setSent] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pending, setPending] = useState(false);

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: { email: "" },
    });

    const onSubmit = async (data: z.infer<typeof formSchema>) => {
        setError(null);
        setPending(true);
        try {
            await authClient.requestPasswordReset({
                email: data.email,
                redirectTo: `${window.location.origin}/reset-password`,
            });
            setSent(true);
        } catch {
            // Always show success — prevents email enumeration attack
            setSent(true);
        } finally {
            setPending(false);
        }
    };

    return (
        <div className="flex flex-col gap-4">
            <Card className="overflow-hidden p-0">
                <CardContent className="p-0">
                    {sent ? (
                        <div className="p-8 flex flex-col items-center text-center gap-6">
                            <div className="size-16 rounded-full bg-indigo-50 flex items-center justify-center">
                                <MailCheckIcon className="size-8 text-indigo-600" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold mb-2">Check your inbox</h1>
                                <p className="text-muted-foreground text-sm leading-relaxed">
                                    If an account exists for that email, we sent a password reset link. Check your spam folder too.
                                </p>
                            </div>
                            <Link href="/sign-in">
                                <Button variant="outline" className="w-full">Back to sign in</Button>
                            </Link>
                        </div>
                    ) : (
                        <div className="grid md:grid-cols-2">
                            <Form {...form}>
                                <form className="p-6 md:p-8" onSubmit={form.handleSubmit(onSubmit)}>
                                    <div className="flex flex-col gap-6">
                                        <div className="flex flex-col items-center text-center">
                                            <h1 className="text-2xl font-bold">Forgot password?</h1>
                                            <p className="text-muted-foreground text-sm text-balance">
                                                Enter your email and we&apos;ll send you a reset link
                                            </p>
                                        </div>
                                        <FormField
                                            control={form.control}
                                            name="email"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Email</FormLabel>
                                                    <FormControl>
                                                        <Input type="email" placeholder="Enter your email" {...field} />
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
                                            {pending ? "Sending..." : "Send Reset Link"}
                                        </Button>
                                        <div className="text-center text-sm text-muted-foreground">
                                            Remember your password?{" "}
                                            <Link href="/sign-in" className="underline underline-offset-4">Sign In</Link>
                                        </div>
                                    </div>
                                </form>
                            </Form>
                            <div className="bg-radial from-sidebar-accent to-sidebar relative hidden md:flex flex-col gap-y-4 justify-center items-center">
                                <Image src="/logo.svg" alt="logo" width={92} height={92} />
                                <p className="text-2xl font-semibold text-white">SAMBAD.AI</p>
                                <p className="text-sm text-white/90">Your Intelligent Conversation Hub</p>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}