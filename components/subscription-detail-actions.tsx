"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  Ban,
  Copy,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  Receipt,
  Trash2,
} from "@/components/icons";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  deleteSubscriptionAction,
  duplicateSubscriptionAction,
  recordChargeAction,
  setSubscriptionArchivedAction,
  setSubscriptionStatusAction,
} from "@/app/app/subscriptions/actions";
import { SubscriptionFormDialog } from "@/components/subscription-form-dialog";
import type { SelectOption } from "@/components/subscription-form";
import type { SubscriptionInput } from "@/lib/validation";
import type { SubscriptionStatus } from "@/lib/generated/prisma/enums";

interface Props {
  id: string;
  name: string;
  status: SubscriptionStatus;
  archived: boolean;
  defaultChargeAmount: string;
  /** Edit-form data + bound update action, supplied by the detail page so
   *  Edit opens as a modal over this page instead of a separate route. */
  edit: {
    defaults: SubscriptionInput;
    categories: SelectOption[];
    paymentMethods: SelectOption[];
    onSubmit: (values: SubscriptionInput) => Promise<{ id: string }>;
  };
}

export function SubscriptionDetailActions({ id, name, status, archived, defaultChargeAmount, edit }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editOpen, setEditOpen] = useState(false);
  const [chargeOpen, setChargeOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [chargeAmount, setChargeAmount] = useState(defaultChargeAmount);
  const [chargeDate, setChargeDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [chargeNote, setChargeNote] = useState("");

  function run(label: string, action: () => Promise<unknown>, after?: () => void) {
    startTransition(async () => {
      try {
        await action();
        toast.success(label);
        after?.();
        router.refresh();
      } catch (error) {
        toast.error(errorMessage(error, "Action failed"));
      }
    });
  }

  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
        <Pencil className="mr-1 size-4" /> Edit
      </Button>
      <Button size="sm" variant="outline" onClick={() => setChargeOpen(true)}>
        <Receipt className="mr-1 size-4" /> Record charge
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" className="size-8" aria-label="More actions">
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem
            onClick={() =>
              run("Duplicated", async () => {
                const created = await duplicateSubscriptionAction(id);
                router.push(`/app/subscriptions/${created.id}`);
              })
            }
          >
            <Copy className="mr-2 size-4" /> Duplicate
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {status === "PAUSED" ? (
            <DropdownMenuItem onClick={() => run("Reactivated", () => setSubscriptionStatusAction(id, "ACTIVE"))}>
              <Play className="mr-2 size-4" /> Reactivate
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={() => run("Paused", () => setSubscriptionStatusAction(id, "PAUSED"))}>
              <Pause className="mr-2 size-4" /> Pause
            </DropdownMenuItem>
          )}
          {status !== "CANCELLED" && (
            <DropdownMenuItem onClick={() => run("Marked cancelled — history kept", () => setSubscriptionStatusAction(id, "CANCELLED"))}>
              <Ban className="mr-2 size-4" /> Mark as cancelled
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          {archived ? (
            <DropdownMenuItem onClick={() => run("Restored", () => setSubscriptionArchivedAction(id, false))}>
              <ArchiveRestore className="mr-2 size-4" /> Restore from archive
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={() => run("Archived", () => setSubscriptionArchivedAction(id, true))}>
              <Archive className="mr-2 size-4" /> Archive
            </DropdownMenuItem>
          )}
          <DropdownMenuItem className="text-destructive" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="mr-2 size-4" /> Delete permanently
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <SubscriptionFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        title={`Edit ${name}`}
        description="Changing the amount records a price-history entry automatically."
        formKey={id}
        defaults={edit.defaults}
        categories={edit.categories}
        paymentMethods={edit.paymentMethods}
        submitLabel="Save changes"
        onSubmit={edit.onSubmit}
      />

      <Dialog open={chargeOpen} onOpenChange={setChargeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record a charge</DialogTitle>
            <DialogDescription>
              Log an actual payment for {name}. Recorded charges power the spending trend and history.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="charge-amount">Amount</FieldLabel>
              <Input id="charge-amount" inputMode="decimal" value={chargeAmount} onChange={(e) => setChargeAmount(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="charge-date">Date</FieldLabel>
              <Input id="charge-date" type="date" value={chargeDate} onChange={(e) => setChargeDate(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="charge-note">Note (optional)</FieldLabel>
              <Input id="charge-note" value={chargeNote} onChange={(e) => setChargeNote(e.target.value)} placeholder="e.g. Annual plan payment" />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setChargeOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={pending || !chargeAmount}
              onClick={() =>
                run(
                  "Charge recorded",
                  () => recordChargeAction(id, { amount: chargeAmount, chargedAt: chargeDate, note: chargeNote || null }),
                  () => setChargeOpen(false),
                )
              }
            >
              Save charge
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {name} permanently?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the subscription together with its recorded charges and price history.
              To stop tracking while keeping history, use “Mark as cancelled” or “Archive” instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() =>
                run("Deleted", () => deleteSubscriptionAction(id), () => router.push("/app/subscriptions"))
              }
            >
              Delete permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
