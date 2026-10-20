"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, MailCheck } from "@/components/icons";
import { AuthShell } from "@/components/auth-shell";
import { GoogleSignIn } from "@/components/google-sign-in";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { signUp } from "@/lib/auth-client";

const schema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(80),
    email: z.email("Enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirm: z.string().min(1, "Confirm your password"),
  })
  .refine((v) => v.password === v.confirm, { message: "Passwords do not match", path: ["confirm"] });

type FormValues = z.infer<typeof schema>;

export function SignupForm({ googleEnabled }: { googleEnabled: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", password: "", confirm: "" },
  });

  async function onSubmit(values: FormValues) {
    setLoading(true);
    setError(null);
    const result = await signUp.email({
      name: values.name,
      email: values.email,
      password: values.password,
      callbackURL: "/login?verified=1",
    });
    if (result.error) {
      setError(result.error.message ?? "Could not create your account.");
      setLoading(false);
      return;
    }
    setDone(true);
    setLoading(false);
  }

  if (done) {
    return (
      <AuthShell
        title="Check your email"
        subtitle="Your account is created. Verify your email address to activate it."
      >
        <Alert className="border-primary/40">
          <MailCheck className="size-4" />
          <AlertDescription>
            We sent a verification link to your inbox. In local development without an email
            provider configured, the link is printed in the server console instead.
          </AlertDescription>
        </Alert>
        <Button asChild className="mt-4 w-full" variant="outline">
          <Link href="/login">Back to sign in</Link>
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start tracking every recurring charge in under a minute."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      {googleEnabled && <GoogleSignIn onError={setError} />}
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <Field data-invalid={!!form.formState.errors.name}>
            <FieldLabel htmlFor="name">Full name</FieldLabel>
            <Input id="name" autoComplete="name" {...form.register("name")} />
            <FieldError errors={form.formState.errors.name ? [{ message: form.formState.errors.name.message! }] : undefined} />
          </Field>
          <Field data-invalid={!!form.formState.errors.email}>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
            <FieldError errors={form.formState.errors.email ? [{ message: form.formState.errors.email.message! }] : undefined} />
          </Field>
          <Field data-invalid={!!form.formState.errors.password}>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <Input id="password" type="password" autoComplete="new-password" {...form.register("password")} />
            <FieldError errors={form.formState.errors.password ? [{ message: form.formState.errors.password.message! }] : undefined} />
          </Field>
          <Field data-invalid={!!form.formState.errors.confirm}>
            <FieldLabel htmlFor="confirm">Confirm password</FieldLabel>
            <Input id="confirm" type="password" autoComplete="new-password" {...form.register("confirm")} />
            <FieldError errors={form.formState.errors.confirm ? [{ message: form.formState.errors.confirm.message! }] : undefined} />
          </Field>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Creating account…" : "Create account"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            By creating an account you agree to the{" "}
            <Link href="/terms" className="underline">terms</Link> and{" "}
            <Link href="/privacy" className="underline">privacy policy</Link> (drafts).
          </p>
        </FieldGroup>
      </form>
    </AuthShell>
  );
}
