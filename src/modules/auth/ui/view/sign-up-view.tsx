// src/modules/auth/ui/view/sign-up-view.tsx
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheckIcon, OctagonAlertIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { FaGithub, FaGoogle } from "react-icons/fa";
import { z } from "zod";

import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";

const formSchema = z
  .object({
    name: z.string().min(1, { message: "Name is required" }),
    email: z.string().email({ message: "Invalid email address" }),
    password: z
      .string()
      .min(8, { message: "Password must be at least 8 characters" })
      .regex(/[A-Z]/, { message: "Password must contain at least one uppercase letter" })
      .regex(/[0-9]/, { message: "Password must contain at least one number" }),
    confirmPassword: z
      .string()
      .min(1, { message: "Confirm Password is required" }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const SignUpView = () => {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [emailSent, setEmailSent] = useState<string | null>(null); // holds email after signup

  const router = useRouter();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    setError(null);
    setPending(true);

    authClient.signUp.email(
      {
        name: data.name,
        email: data.email,
        password: data.password,
        callbackURL: "/",
      },
      {
        onSuccess: () => {
          setPending(false);
          // Show "check your email" screen
          setEmailSent(data.email);
        },
        onError: ({ error }) => {
          setPending(false);
          // Existing email — redirect to sign-in with message
          if (
            error.message?.toLowerCase().includes("already") ||
            error.message?.toLowerCase().includes("exist") ||
            error.status === 422
          ) {
            router.push(
              `/sign-in?error=account_exists&email=${encodeURIComponent(data.email)}`
            );
            return;
          }
          setError(error.message);
        },
      }
    );
  };

  const onSocial = (provider: "github" | "google") => {
    setError(null);
    setPending(true);
    authClient.signIn.social(
      { provider, callbackURL: "/" },
      {
        onSuccess: () => setPending(false),
        onError: ({ error }) => {
          setError(error.message);
          setPending(false);
        },
      }
    );
  };

  // ── Email sent state ──────────────────────────────────────────────────────
  if (emailSent) {
    return (
      <div className="flex flex-col gap-4">
        <Card className="overflow-hidden p-0">
          <CardContent className="p-0">
            <div className="p-8 flex flex-col items-center text-center gap-6">
              <div className="size-16 rounded-full bg-indigo-50 flex items-center justify-center">
                <MailCheckIcon className="size-8 text-indigo-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold mb-2">Check your inbox</h1>
                <p className="text-muted-foreground text-sm leading-relaxed max-w-sm">
                  We sent a verification link to{" "}
                  <strong className="text-foreground">{emailSent}</strong>.
                  Click the link to activate your account.
                </p>
              </div>
              <div className="w-full bg-muted/50 rounded-lg p-4 text-sm text-muted-foreground text-left space-y-1">
                <p>📬 Check your spam folder if you don&apos;t see it</p>
                <p>⏰ The link expires in 1 hour</p>
              </div>
              <Button
                variant="outline"
                className="w-full"
                onClick={async () => {
                  await authClient.sendVerificationEmail({
                    email: emailSent,
                    callbackURL: "/",
                  });
                  setError(null);
                  alert("Verification email resent! Check your inbox.");
                }}
              >
                Resend verification email
              </Button>
              <Link
                href="/sign-in"
                className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
              >
                Back to sign in
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ── Sign up form ──────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-4">
      <Card className="overflow-hidden p-0">
        <CardContent className="grid p-0 md:grid-cols-2">
          <Form {...form}>
            <form className="p-6 md:p-8" onSubmit={form.handleSubmit(onSubmit)}>
              <div className="flex flex-col gap-6">
                <div className="flex flex-col items-center text-center">
                  <h1 className="text-2xl font-bold">Let&apos;s Get Started!</h1>
                  <p className="text-muted-foreground text-balance">
                    Create your account
                  </p>
                </div>

                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input type="text" placeholder="Enter your name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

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

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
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

                <Button type="submit" disabled={pending} className="w-full cursor-pointer">
                  {pending ? "Creating account..." : "Create Account"}
                </Button>

                <div className="after:border-border relative text-center text-sm after:absolute after:inset-0 after:top-1/2 after:z-0 after:flex after:items-center after:border-t">
                  <span className="bg-card text-muted-foreground relative z-10 px-2">
                    Or continue with
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Button type="button" variant="outline" disabled={pending} className="w-full cursor-pointer" onClick={() => onSocial("google")}>
                    <FaGoogle />
                  </Button>
                  <Button type="button" variant="outline" disabled={pending} className="w-full cursor-pointer" onClick={() => onSocial("github")}>
                    <FaGithub />
                  </Button>
                </div>

                <div className="text-center text-sm text-muted-foreground">
                  Already have an account?{" "}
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
        </CardContent>
      </Card>

      <div className="text-muted-foreground text-center text-xs text-balance">
        By signing up, you agree to our{" "}
        <Link href="/terms-of-service" className="underline underline-offset-4">Terms of Service</Link>{" "}
        and{" "}
        <Link href="/privacy-policy" className="underline underline-offset-4">Privacy Policy</Link>.
      </div>
    </div>
  );
};