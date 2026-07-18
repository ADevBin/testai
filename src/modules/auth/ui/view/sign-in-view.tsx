// src/modules/auth/ui/view/sign-in-view.tsx
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheckIcon, OctagonAlertIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { FaGithub, FaGoogle } from "react-icons/fa";
import { z } from "zod";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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

const formSchema = z.object({
  email: z.string().email({ message: "Invalid email address" }),
  password: z.string().min(1, { message: "Password is required" }),
});

const SignInForm = () => {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [resendingTo, setResendingTo] = useState<string | null>(null);
  const [resendSuccess, setResendSuccess] = useState(false);

  // FIX: hold URL-derived state, populated after mount
  const [urlError, setUrlError] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);

  const router = useRouter();
  const searchParams = useSearchParams();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  // FIX: apply URL-derived values after mount, so SSR and first client
  // render produce an identical tree (no useId() mismatch)
  useEffect(() => {
    const urlErrorParam = searchParams.get("error");
    const emailFromUrl = searchParams.get("email") ?? "";
    const verifiedParam = searchParams.get("verified") === "true";

    setUrlError(urlErrorParam);
    setVerified(verifiedParam);

    if (emailFromUrl) {
      form.setValue("email", emailFromUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    setError(null);
    setPending(true);

    authClient.signIn.email(
      { email: data.email, password: data.password, callbackURL: "/" },
      {
        onSuccess: () => {
          setPending(false);
          router.push("/");
        },
        onError: ({ error }) => {
          setPending(false);
          if (error.status === 403) {
            setError("__unverified__");
            setResendingTo(data.email);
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

  const handleResendVerification = async () => {
    if (!resendingTo) return;
    try {
      await authClient.sendVerificationEmail({
        email: resendingTo,
        callbackURL: "/",
      });
      setResendSuccess(true);
    } catch {
      setError("Failed to resend. Please try again.");
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="overflow-hidden p-0">
        <CardContent className="grid p-0 md:grid-cols-2">
          <Form {...form}>
            <form className="p-6 md:p-8" onSubmit={form.handleSubmit(onSubmit)}>
              <div className="flex flex-col gap-6">
                <div className="flex flex-col items-center text-center">
                  <h1 className="text-2xl font-bold">Welcome Back!</h1>
                  <p className="text-muted-foreground text-balance">
                    Login to your account
                  </p>
                </div>

                {urlError === "account_exists" && (
                  <Alert className="bg-blue-50 border-blue-200">
                    <OctagonAlertIcon className="h-4 w-4 text-blue-600" />
                    <AlertTitle className="text-blue-800">Account already exists</AlertTitle>
                    <AlertDescription className="text-blue-700 text-sm">
                      An account with this email already exists. Sign in below.
                    </AlertDescription>
                  </Alert>
                )}

                {verified && (
                  <Alert className="bg-green-50 border-green-200">
                    <MailCheckIcon className="h-4 w-4 text-green-600" />
                    <AlertTitle className="text-green-800">Email verified!</AlertTitle>
                    <AlertDescription className="text-green-700 text-sm">
                      Your email has been verified. You can now sign in.
                    </AlertDescription>
                  </Alert>
                )}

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
                      <div className="flex items-center justify-between">
                        <FormLabel>Password</FormLabel>
                        <Link
                          href="/forgot-password"
                          className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
                        >
                          Forgot password?
                        </Link>
                      </div>
                      <FormControl>
                        <Input type="password" placeholder="Enter your password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {error === "__unverified__" && (
                  <Alert className="bg-amber-50 border-amber-200">
                    <MailCheckIcon className="h-4 w-4 text-amber-600" />
                    <AlertTitle className="text-amber-800">Email not verified</AlertTitle>
                    <AlertDescription className="text-amber-700 text-sm">
                      Please verify your email before signing in.{" "}
                      {resendSuccess ? (
                        <span className="font-medium">Verification email sent!</span>
                      ) : (
                        <button
                          type="button"
                          onClick={handleResendVerification}
                          className="font-medium underline underline-offset-2 cursor-pointer"
                        >
                          Resend verification email
                        </button>
                      )}
                    </AlertDescription>
                  </Alert>
                )}

                {!!error && error !== "__unverified__" && (
                  <Alert className="bg-destructive/10 border-none">
                    <OctagonAlertIcon className="h-4 w-4 text-destructive" />
                    <AlertTitle>{error}</AlertTitle>
                  </Alert>
                )}

                <Button type="submit" disabled={pending} className="w-full cursor-pointer">
                  {pending ? "Signing In..." : "Sign In"}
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
                  Don&apos;t have an account?{" "}
                  <Link href="/sign-up" className="underline underline-offset-4">Sign Up</Link>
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
        By signing in, you agree to our{" "}
        <Link href="/terms-of-service" className="underline underline-offset-4">Terms of Service</Link>{" "}
        and{" "}
        <Link href="/privacy-policy" className="underline underline-offset-4">Privacy Policy</Link>.
      </div>
    </div>
  );
};

// FIX: render the same form structure in the fallback (the form itself,
// not the inner SignInForm) so SSR and client first-paint trees match.
// Suspense is still required because useSearchParams needs it, but the
// fallback is now visually identical to the real form.
export const SignInView = () => (
  <Suspense fallback={<SignInForm />}>
    <SignInForm />
  </Suspense>
);