"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, ReceiptText } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { SubscriptionsExplorer } from "@/components/subscriptions-explorer";
import {
  SubscriptionsPageDialog,
  type SubscriptionDialogData,
} from "@/components/subscriptions-page-dialog";
import type { SubscriptionInput } from "@/lib/validation";
import { createSubscriptionAction, updateSubscriptionAction } from "./subscriptions/actions";
import { blankSubscriptionDefaults } from "./subscriptions/form-data";
import { AppPageSkeleton } from "@/components/app-page-skeleton";
import { getSubscriptionEditDefaults, getSubscriptionsPageData } from "./query-actions";

/**
 * Subscriptions page, client-side: the list, categories and dialog options
 * come from TanStack Query (cached 30s, instant on revisit, prefetched on
 * sidebar hover). Create/update still go through the existing server
 * actions; after one succeeds the subscriptions, dashboard and analytics
 * queries are invalidated so every cached total refreshes.
 */
export function SubscriptionsClient({
  dialogNew,
  editId,
}: {
  dialogNew: boolean;
  editId: string | null;
}) {
  const queryClient = useQueryClient();
  const {
    data: payload,
    isPending,
    isError,
    refetch,
  } = useQuery({ queryKey: ["subscriptions"], queryFn: getSubscriptionsPageData });
  const editQuery = useQuery({
    queryKey: ["subscription-edit", editId],
    queryFn: () => getSubscriptionEditDefaults(editId ?? ""),
    enabled: editId !== null,
  });
  if (isPending) return <AppPageSkeleton />;
  if (isError || !payload) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">Couldn&apos;t load subscriptions.</p>
        <Button onClick={() => refetch()}>Retry</Button>
      </div>
    );
  }

  const { items, categories, paymentMethods } = payload;
  const options = { categories, paymentMethods };
  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["subscriptions"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      queryClient.invalidateQueries({ queryKey: ["analytics"] }),
    ]);
  };

  // Add/edit happen in a modal hosted here. Every trigger in the app links
  // to /app/subscriptions?new=1 or ?edit=<id> (the old /new and /[id]/edit
  // pages redirect to these params — see next.config redirects).
  let dialog: ReactNode = null;
  if (editId) {
    const defaults = editQuery.data ?? null;
    if (defaults) {
      const submit = async (values: SubscriptionInput) => {
        const res = await updateSubscriptionAction(editId, values);
        await invalidateAll();
        return res;
      };
      const data: SubscriptionDialogData = {
        defaults,
        ...options,
        onSubmit: submit,
      };
      dialog = (
        <SubscriptionsPageDialog
          key={`edit-${editId}`}
          mode="edit"
          formKey={editId}
          subscriptionName={defaults.name}
          data={data}
        />
      );
    }
  }

  if (!dialog && dialogNew) {
    const data: SubscriptionDialogData = {
      defaults: blankSubscriptionDefaults(payload.prefsCurrency),
      ...options,
      onSubmit: async (values: SubscriptionInput) => {
        const res = await createSubscriptionAction(values);
        await invalidateAll();
        return res;
      },
    };
    dialog = <SubscriptionsPageDialog key="new" mode="create" formKey="new" data={data} />;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        icon={ReceiptText}
        title="Subscriptions"
        description={`${items.filter((i) => !i.archived).length} tracked · click a row for details, charges and price history.`}
        actions={
          <Button asChild>
            <Link href="/app/subscriptions?new=1">
              <Plus className="mr-1 size-4" /> Add subscription
            </Link>
          </Button>
        }
      />
      <SubscriptionsExplorer items={items} categories={categories} onMutated={invalidateAll} />
      {dialog}
    </div>
  );
}
