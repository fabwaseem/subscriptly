"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { TriangleAlert } from "@/components/icons";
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { CardHeading } from "@/components/signature";
import { signOut } from "@/lib/auth-client";
import { deleteAccountAction } from "@/app/app/settings/actions";

export function DangerZone() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function deleteAccount() {
    startTransition(async () => {
      try {
        await deleteAccountAction();
        await signOut();
        router.push("/");
        router.refresh();
      } catch (error) {
        toast.error(errorMessage(error, "Could not delete your account"));
        setOpen(false);
      }
    });
  }

  return (
    <Card className="border-destructive/40 bg-destructive/[0.02]">
      <CardHeader>
        <CardHeading
          icon={TriangleAlert}
          tone="destructive"
          title={<span className="text-destructive">Danger zone</span>}
          description="Deleting your account permanently removes your subscriptions, categories, payment methods, charges, notifications and settings. This cannot be undone — download a backup first if you might need the data."
        />
      </CardHeader>
      <CardContent>
        <AlertDialog open={open} onOpenChange={setOpen}>
          <AlertDialogTrigger asChild>
            <Button variant="destructive">Delete my account</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account permanently?</AlertDialogTitle>
              <AlertDialogDescription>
                All of your Subscriptly data will be deleted immediately and cannot be recovered.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={pending}>Keep my account</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-white hover:bg-destructive/90"
                onClick={(e) => {
                  e.preventDefault();
                  deleteAccount();
                }}
                disabled={pending}
              >
                {pending ? "Deleting…" : "Yes, delete everything"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}
