import { SubscriptionsClient } from "../subscriptions-client";

export const metadata = { title: "Subscriptions" };

export default async function SubscriptionsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string; edit?: string }>;
}) {
  const params = await searchParams;
  const editId = typeof params.edit === "string" && params.edit ? params.edit : null;
  return <SubscriptionsClient dialogNew={params.new !== undefined} editId={editId} />;
}
