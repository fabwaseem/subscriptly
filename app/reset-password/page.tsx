"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle } from "@/components/icons";
import { AuthShell } from "@/components/auth-shell";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";

const schema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirm: z.string().min(1, "Confirm your new password"),
  })
  .refine((v) => v.password === v.confirm, { message: "Passwords do not match", path: ["confirm"] });

type FormValues = z.infer<typeof schema>;

function ResetForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [error, setError] = useState<string | null>(
    token ? null : "This reset link is missing its token. Request a new one.",
  );
  const [loading, setLoading] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirm: "" },
  });

  async function onSubmit(values: FormValues) {
    if (!token) return;
    setLoading(true);
    setError(null);
    const result = await authClient.resetPassword({
      newPassword: values.password,
      token,
    });
    if (result.error) {
      setError(result.error.message ?? "The reset link may have expired. Request a new one.");
      setLoading(false);
      return;
    }
    router.push("/login");
  }

  return (
    <AuthShell title="Set a new password" subtitle="Choose a strong password for your Subscriptly account.">
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FieldGroup>
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <Field data-invalid={!!form.formState.errors.password}>
            <FieldLabel htmlFor="password">New password</FieldLabel>
            <Input id="password" type="password" autoComplete="new-password" disabled={!token} {...form.register("password")} />
            <FieldError errors={form.formState.errors.password ? [{ message: form.formState.errors.password.message! }] : undefined} />
          </Field>
          <Field data-invalid={!!form.formState.errors.confirm}>
            <FieldLabel htmlFor="confirm">Confirm new password</FieldLabel>
            <Input id="confirm" type="password" autoComplete="new-password" disabled={!token} {...form.register("confirm")} />
            <FieldError errors={form.formState.errors.confirm ? [{ message: form.formState.errors.confirm.message! }] : undefined} />
          </Field>
          <Button type="submit" className="w-full" disabled={loading || !token}>
            {loading ? "Updating…" : "Update password"}
          </Button>
          {!token && (
            <p className="text-center text-sm">
              <Link href="/forgot-password" className="text-primary hover:underline">
                Request a new reset link
              </Link>
            </p>
          )}
        </FieldGroup>
      </form>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetForm />
    </Suspense>
  );
}
