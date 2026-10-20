"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { errorMessage } from "@/lib/error-messages";
import { Button } from "@/components/ui/button";
import { Plus } from "@/components/icons";
import { AddPaymentMethodDialog } from "@/components/add-payment-method-dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CURRENCIES } from "@/lib/constants";
import {
  subscriptionInputSchema,
  type SubscriptionInput,
} from "@/lib/validation";

export interface SelectOption {
  id: string;
  name: string;
}

interface Props {
  defaults: SubscriptionInput;
  categories: SelectOption[];
  paymentMethods: SelectOption[];
  submitLabel: string;
  /** Success toast text — hosts like the convert flow override the default. */
  successMessage?: string;
  onSubmit: (values: SubscriptionInput) => Promise<{ id: string }>;
  /** Called instead of navigating away when the user cancels (modal host). */
  onCancel?: () => void;
  /** Called with the saved id after a successful submit (modal host closes + refreshes). */
  onSaved?: (id: string) => void;
  /** Offer a "View" action on the success toast that opens the detail page (create mode). */
  showViewAction?: boolean;
}

/** Small-caps section label with a trailing hairline, mirroring the sidebar group labels. */
function SectionTitle({ children }: { children: string }) {
  return (
    <div className="mb-4 flex items-center gap-2.5">
      <h3 className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        {children}
      </h3>
      <span aria-hidden="true" className="h-px flex-1 bg-border" />
    </div>
  );
}

const NONE = "__none";

export function SubscriptionForm({
  defaults,
  categories,
  paymentMethods,
  submitLabel,
  successMessage = "Subscription saved",
  onSubmit,
  onCancel,
  onSaved,
  showViewAction = false,
}: Props) {
  const router = useRouter();
  const [tagsText, setTagsText] = useState(defaults.tags.join(", "));
  const [submitting, setSubmitting] = useState(false);
  const [methods, setMethods] = useState<SelectOption[]>(paymentMethods);
  const [addCardOpen, setAddCardOpen] = useState(false);

  const form = useForm<SubscriptionInput>({
    resolver: zodResolver(subscriptionInputSchema),
    defaultValues: defaults,
  });
  const { register, handleSubmit, control, formState } = form;
  const status = useWatch({ control, name: "status" });

  async function submit(values: SubscriptionInput) {
    setSubmitting(true);
    try {
      const payload: SubscriptionInput = {
        ...values,
        tags: tagsText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        startDate: values.startDate || null,
        trialEndsAt: values.trialEndsAt || null,
        categoryId: values.categoryId === NONE || !values.categoryId ? null : values.categoryId,
        paymentMethodId:
          values.paymentMethodId === NONE || !values.paymentMethodId ? null : values.paymentMethodId,
        provider: values.provider || null,
        website: values.website || null,
        description: values.description || null,
        notes: values.notes || null,
      };
      const { id } = await onSubmit(payload);
      toast.success(
        successMessage,
        showViewAction
          ? {
              action: {
                label: "View",
                onClick: () => router.push(`/app/subscriptions/${id}`),
              },
            }
          : undefined,
      );
      setSubmitting(false);
      onSaved?.(id);
    } catch (error) {
      toast.error(errorMessage(error, "Could not save the subscription"));
      setSubmitting(false);
    }
  }

  const err = (name: keyof SubscriptionInput) =>
    formState.errors[name] ? [{ message: String(formState.errors[name]?.message) }] : undefined;

  return (
    <>
    <form
      onSubmit={handleSubmit(submit)}
      noValidate
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        <div className="flex flex-col gap-7">
          <section>
            <SectionTitle>Basics</SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!formState.errors.name}>
                <FieldLabel htmlFor="name">Name *</FieldLabel>
                <Input id="name" placeholder="Netflix" {...register("name")} />
                <FieldError errors={err("name")} />
              </Field>
              <Field>
                <FieldLabel htmlFor="provider">Provider</FieldLabel>
                <Input id="provider" placeholder="Netflix, Inc." {...register("provider")} />
              </Field>
            </div>
          </section>

          <section>
            <SectionTitle>Billing</SectionTitle>
            <div className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <Field data-invalid={!!formState.errors.amount}>
                  <FieldLabel htmlFor="amount">Amount *</FieldLabel>
                  <Input id="amount" inputMode="decimal" placeholder="15.49" {...register("amount")} />
                  <FieldError errors={err("amount")} />
                </Field>
                <Field>
                  <FieldLabel>Currency</FieldLabel>
                  <Controller
                    control={control}
                    name="currency"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CURRENCIES.map((code) => (
                            <SelectItem key={code} value={code}>
                              {code}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </Field>
                <Field>
                  <FieldLabel>Status</FieldLabel>
                  <Controller
                    control={control}
                    name="status"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ACTIVE">Active</SelectItem>
                          <SelectItem value="TRIAL">Free trial</SelectItem>
                          <SelectItem value="PAUSED">Paused</SelectItem>
                          <SelectItem value="CANCELLED">Cancelled</SelectItem>
                          <SelectItem value="EXPIRED">Expired</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Field data-invalid={!!formState.errors.intervalCount}>
                  <FieldLabel htmlFor="intervalCount">Bill every</FieldLabel>
                  <Input
                    id="intervalCount"
                    type="number"
                    min={1}
                    max={365}
                    {...register("intervalCount", { valueAsNumber: true })}
                  />
                  <FieldError errors={err("intervalCount")} />
                </Field>
                <Field>
                  <FieldLabel>Interval</FieldLabel>
                  <Controller
                    control={control}
                    name="intervalUnit"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="WEEK">Week(s)</SelectItem>
                          <SelectItem value="MONTH">Month(s)</SelectItem>
                          <SelectItem value="QUARTER">Quarter(s)</SelectItem>
                          <SelectItem value="YEAR">Year(s)</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                </Field>
                <Field data-invalid={!!formState.errors.billingAnchor}>
                  <FieldLabel htmlFor="billingAnchor">Next billing date *</FieldLabel>
                  <Input id="billingAnchor" type="date" {...register("billingAnchor")} />
                  <FieldError errors={err("billingAnchor")} />
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="startDate">Start date</FieldLabel>
                  <Input id="startDate" type="date" {...register("startDate")} />
                </Field>
                {status === "TRIAL" && (
                  <Field>
                    <FieldLabel htmlFor="trialEndsAt">Trial ends</FieldLabel>
                    <Input id="trialEndsAt" type="date" {...register("trialEndsAt")} />
                  </Field>
                )}
              </div>
            </div>
          </section>

          <section>
            <SectionTitle>Details</SectionTitle>
            <div className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel>Category</FieldLabel>
                  <Controller
                    control={control}
                    name="categoryId"
                    render={({ field }) => (
                      <Select
                        value={field.value ?? NONE}
                        onValueChange={(v) => field.onChange(v === NONE ? null : v)}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="No category" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NONE}>No category</SelectItem>
                          {categories.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </Field>
                <Field>
                  <div className="flex items-center justify-between gap-2">
                    <FieldLabel>Payment method</FieldLabel>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      onClick={() => setAddCardOpen(true)}
                    >
                      <Plus className="mr-1 size-3.5" /> Add card
                    </Button>
                  </div>
                  <Controller
                    control={control}
                    name="paymentMethodId"
                    render={({ field }) => (
                      <Select
                        value={field.value ?? NONE}
                        onValueChange={(v) => field.onChange(v === NONE ? null : v)}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="None recorded" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NONE}>None recorded</SelectItem>
                          {methods.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="website">Website</FieldLabel>
                <Input id="website" placeholder="https://…" {...register("website")} />
                <FieldError errors={err("website")} />
              </Field>

              <Field>
                <FieldLabel htmlFor="tags">Tags (comma separated)</FieldLabel>
                <Input
                  id="tags"
                  placeholder="video, family, work"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="notes">Notes</FieldLabel>
                <Textarea id="notes" rows={3} placeholder="Anything worth remembering about this subscription…" {...register("notes")} />
              </Field>
            </div>
          </section>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-border bg-muted/50 px-6 py-4">
        <Button type="button" variant="ghost" onClick={() => onCancel?.()}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>

    <AddPaymentMethodDialog
      open={addCardOpen}
      onOpenChange={setAddCardOpen}
      onCreated={(method) => {
        // Append the new method and select it in place — the rest of the
        // form (including everything typed so far) is untouched.
        setMethods((prev) => [...prev, method]);
        form.setValue("paymentMethodId", method.id, { shouldDirty: true });
      }}
    />
    </>
  );
}
