"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, Landmark, Pencil, Plus, Trash2, Wallet } from "@/components/icons";
import { toast } from "sonner";
import { errorMessage } from "@/lib/error-messages";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { BrandDialogContent } from "@/components/signature";
import {
  EMPTY_PAYMENT_METHOD_FORM,
  PaymentMethodFields,
  paymentMethodPayloadError,
  toPaymentMethodPayload,
  type PaymentMethodFormState,
} from "@/components/payment-method-fields";
import {
  createPaymentMethodAction,
  deletePaymentMethodAction,
  updatePaymentMethodAction,
} from "@/app/app/manage/actions";

export interface PaymentMethodItem {
  id: string;
  name: string;
  type: "CARD" | "BANK" | "PAYPAL" | "OTHER";
  brand: string | null;
  last4: string | null;
  expiryMonth: number | null;
  expiryYear: number | null;
  isDefault: boolean;
  count: number;
}

const TYPE_ICONS = { CARD: CreditCard, BANK: Landmark, PAYPAL: Wallet, OTHER: Wallet } as const;
const TYPE_LABELS = { CARD: "Card", BANK: "Account", PAYPAL: "PayPal", OTHER: "Other" } as const;

/**
 * Deep, provider-derived card surfaces. Sadapay gets its signature
 * green-on-dark; Visa/Mastercard/PayPal get their family colors; anything
 * else falls back to the app's own ink → money-green brand gradient.
 */
function cardSurface(item: PaymentMethodItem): string {
  const haystack = `${item.name} ${item.brand ?? ""}`.toLowerCase();
  if (haystack.includes("sadapay")) {
    return "radial-gradient(130% 160% at 88% -10%, rgba(46, 204, 113, 0.55), transparent 55%), linear-gradient(140deg, #081510 0%, #0b3520 52%, #04120b 100%)";
  }
  if (haystack.includes("visa")) {
    return "radial-gradient(120% 160% at 90% -10%, rgba(96, 165, 250, 0.35), transparent 55%), linear-gradient(135deg, #0a1e46 0%, #14397c 55%, #081a3a 100%)";
  }
  if (haystack.includes("mastercard") || haystack.includes("master")) {
    return "radial-gradient(120% 160% at 88% -10%, rgba(247, 158, 27, 0.30), transparent 52%), linear-gradient(140deg, #171310 0%, #292019 55%, #0f0c09 100%)";
  }
  if (haystack.includes("paypal")) {
    return "linear-gradient(135deg, #07305f 0%, #003087 55%, #001a45 100%)";
  }
  if (item.type === "BANK" || haystack.includes("bank")) {
    return "radial-gradient(120% 160% at 88% -10%, rgba(148, 163, 184, 0.28), transparent 55%), linear-gradient(140deg, #131922 0%, #243242 55%, #0c1016 100%)";
  }
  return "radial-gradient(120% 160% at 88% -10%, rgba(61, 190, 124, 0.35), transparent 55%), linear-gradient(135deg, #16150f 0%, #1e2f22 55%, #0a4d2a 125%)";
}

/** Gold EMV chip, drawn like the one printed on a physical card. */
function CardChip() {
  return (
    <svg
      viewBox="0 0 44 32"
      className="h-8 w-11 shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="pm-chip-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f6d67c" />
          <stop offset="50%" stopColor="#d9a83f" />
          <stop offset="100%" stopColor="#f0cd72" />
        </linearGradient>
      </defs>
      <rect
        x="0.75"
        y="0.75"
        width="42.5"
        height="30.5"
        rx="6"
        fill="url(#pm-chip-gold)"
        stroke="#8a6420"
        strokeWidth="1.5"
      />
      <path
        d="M0.75 11h11.5M0.75 21h11.5M43.25 11H31.75M43.25 21H31.75M15.75 0.75v30.5M28.25 0.75v30.5"
        stroke="#8a6420"
        strokeWidth="1.1"
        opacity="0.7"
      />
      <rect x="15.75" y="11" width="12.5" height="10" fill="none" stroke="#8a6420" strokeWidth="1.1" opacity="0.7" />
    </svg>
  );
}

/** Contactless "waves" glyph printed near the top of modern cards. */
function ContactlessGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M7.2 9.4a3.8 3.8 0 0 1 0 5.2" />
      <path d="M10.1 7a7.2 7.2 0 0 1 0 10" />
      <path d="M13 4.6a10.6 10.6 0 0 1 0 14.8" />
      <path d="M15.9 2.2a14 14 0 0 1 0 19.6" opacity="0.5" />
    </svg>
  );
}

/** Brand mark printed bottom-right: VISA wordmark, Mastercard circles, or the stored brand. */
function BrandMark({ item }: { item: PaymentMethodItem }) {
  const haystack = `${item.name} ${item.brand ?? ""}`.toLowerCase();
  if (haystack.includes("visa")) {
    return (
      <span className="text-lg font-black tracking-[0.1em] text-white italic [text-shadow:0_1px_2px_rgba(0,0,0,0.4)]">
        VISA
      </span>
    );
  }
  if (haystack.includes("mastercard") || haystack.includes("master")) {
    return (
      <svg viewBox="0 0 38 24" className="h-6 w-[38px] shrink-0" role="img" aria-label="Mastercard">
        <circle cx="15" cy="12" r="8.5" fill="#EB001B" />
        <circle cx="23" cy="12" r="8.5" fill="#F79E1B" fillOpacity="0.85" />
      </svg>
    );
  }
  if (item.brand) {
    return (
      <span className="text-sm font-bold tracking-[0.18em] text-white/90 uppercase">
        {item.brand}
      </span>
    );
  }
  const Icon = TYPE_ICONS[item.type];
  return <Icon className="size-6 text-white/80" />;
}

/**
 * The method rendered as a physical bank card: true card proportions, a
 * provider gradient, chip, printed number/expiry and brand mark. It is a
 * designed object, so it looks identical in light and dark themes.
 */
function BankCard({ item }: { item: PaymentMethodItem }) {
  const TypeIcon = TYPE_ICONS[item.type];
  const expiry =
    item.expiryMonth && item.expiryYear
      ? `${String(item.expiryMonth).padStart(2, "0")}/${String(item.expiryYear).slice(-2)}`
      : null;

  return (
    <div
      className="relative aspect-[1.586] w-full overflow-hidden rounded-[1.35rem] text-white shadow-pop"
      style={{ background: cardSurface(item) }}
    >
      {/* Diagonal sheen sweeping the surface */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_22%,rgba(255,255,255,0.14)_42%,rgba(255,255,255,0.03)_56%,transparent_74%)]"
      />
      {/* Hairline inner border + top light line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.28),inset_0_0_0_1px_rgba(255,255,255,0.10)]"
      />
      {/* Decorative provider watermark: kept fully inside the card with
          positive offsets only (top-4 right-4 — it never crosses the rounded
          border / overflow-hidden edge, so its silhouette can't be clipped
          by the corner radius), softened with a radial mask fade and a
          slight rotate, and layered beneath the printed details (the
          content wrapper below is relative, so number / holder / expiry
          always paint above it). */}
      <TypeIcon
        aria-hidden="true"
        className="pointer-events-none absolute top-4 right-4 size-24 rotate-12 text-white/10 [mask-image:radial-gradient(circle_at_center,black_40%,transparent_72%)] [-webkit-mask-image:radial-gradient(circle_at_center,black_40%,transparent_72%)]"
      />
      <div className="relative flex h-full flex-col p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <p className="min-w-0 truncate font-heading text-base font-semibold tracking-[0.04em] sm:text-lg">
            {item.name}
          </p>
          {item.type === "CARD" ? (
            <ContactlessGlyph className="size-6 shrink-0 text-white/85" />
          ) : (
            <TypeIcon className="size-6 shrink-0 text-white/70" />
          )}
        </div>

        <div className="mt-4 flex items-center sm:mt-5">
          {item.type === "CARD" ? (
            <CardChip />
          ) : (
            <span className="rounded-md border border-white/25 px-2 py-1 text-[10px] font-semibold tracking-[0.22em] text-white/75 uppercase">
              {item.type === "BANK" ? "Bank account" : TYPE_LABELS[item.type]}
            </span>
          )}
        </div>

        <p className="mt-3 font-mono text-xl font-medium tracking-[0.16em] [text-shadow:0_1px_2px_rgba(0,0,0,0.4)] sm:mt-4 sm:text-[26px]">
          {item.last4 ? `•••• ${item.last4}` : "•••• ••••"}
        </p>

        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
          <div>
            <p className="text-[9px] font-semibold tracking-[0.24em] text-white/55 uppercase">
              {expiry ? "Exp" : "Type"}
            </p>
            <p className="mt-0.5 font-mono text-sm tracking-[0.08em]">
              {expiry ?? TYPE_LABELS[item.type]}
            </p>
          </div>
          {item.isDefault && (
            <span className="mb-0.5 rounded-full border border-white/30 bg-white/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.16em] uppercase">
              Default
            </span>
          )}
          <BrandMark item={item} />
        </div>
      </div>
    </div>
  );
}

export function PaymentMethodsManager({ items }: { items: PaymentMethodItem[] }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<PaymentMethodItem | null>(null);
  const [deleting, setDeleting] = useState<PaymentMethodItem | null>(null);

  const [formState, setFormState] = useState<PaymentMethodFormState>(EMPTY_PAYMENT_METHOD_FORM);

  function fill(item: PaymentMethodItem | null) {
    setEditing(item);
    setFormState(
      item
        ? {
            name: item.name,
            type: item.type,
            brand: item.brand ?? "",
            last4: item.last4 ?? "",
            expiryMonth: item.expiryMonth ? String(item.expiryMonth) : "",
            expiryYear: item.expiryYear ? String(item.expiryYear) : "",
            isDefault: item.isDefault,
          }
        : EMPTY_PAYMENT_METHOD_FORM,
    );
    setDialogOpen(true);
  }

  function save() {
    const payload = toPaymentMethodPayload(formState);
    const validationError = paymentMethodPayloadError(payload);
    if (validationError) {
      toast.error(validationError);
      return;
    }
    startTransition(async () => {
      try {
        if (editing) {
          await updatePaymentMethodAction(editing.id, payload);
          toast.success("Payment method updated");
        } else {
          await createPaymentMethodAction(payload);
          toast.success("Payment method added");
        }
        setDialogOpen(false);
        router.refresh();
      } catch (error) {
        toast.error(errorMessage(error, "Could not save payment method"));
      }
    });
  }

  function remove() {
    if (!deleting) return;
    startTransition(async () => {
      try {
        await deletePaymentMethodAction(deleting.id);
        toast.success("Payment method removed");
        setDeleting(null);
        router.refresh();
      } catch (error) {
        toast.error(errorMessage(error, "Could not remove payment method"));
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {items.length} payment method{items.length === 1 ? "" : "s"} · only labels and last-4 digits are stored, never full card numbers.
        </p>
        <Button size="sm" onClick={() => fill(null)}>
          <Plus className="mr-1 size-4" /> Add method
        </Button>
      </div>

      <div className="grid gap-x-5 gap-y-7 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <div key={item.id} className="w-full max-w-[440px]">
            <BankCard item={item} />
            <div className="mt-3 flex items-center justify-between gap-2 px-1">
              <p className="text-xs text-muted-foreground">
                Used by {item.count} subscription{item.count === 1 ? "" : "s"}
              </p>
              <div className="flex shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 text-muted-foreground hover:text-foreground"
                  aria-label={`Edit ${item.name}`}
                  onClick={() => fill(item)}
                >
                  <Pencil className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  aria-label={`Delete ${item.name}`}
                  onClick={() => setDeleting(item)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={() => fill(null)}
          className="flex aspect-[1.586] w-full max-w-[440px] flex-col items-center justify-center gap-3 rounded-[1.35rem] border-2 border-dashed border-border text-muted-foreground transition-colors hover:border-primary/60 hover:bg-primary/[0.04] hover:text-primary"
        >
          <span className="flex size-11 items-center justify-center rounded-full border border-dashed border-current">
            <Plus className="size-5" />
          </span>
          <span className="text-sm font-medium">Add a payment method</span>
        </button>

        {items.length === 0 && (
          <p className="text-sm text-muted-foreground sm:col-span-2 xl:col-span-3">
            No payment methods yet. Add one to see which card each subscription charges.
          </p>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <BrandDialogContent
          icon={CreditCard}
          title={editing ? "Edit payment method" : "Add payment method"}
          description="Only a label and the last 4 digits are stored — never the full card number."
          className="sm:max-w-md"
          footer={
            <>
              <Button variant="ghost" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={save} disabled={!formState.name.trim()}>Save</Button>
            </>
          }
        >
          <PaymentMethodFields value={formState} onChange={setFormState} />
        </BrandDialogContent>
      </Dialog>

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Subscriptions using it will show “no payment method”. Their billing is not affected —
              Subscriptly only records which method you use.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={remove}>
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
