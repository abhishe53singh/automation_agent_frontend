import type { Route } from "next";
import { redirect } from "next/navigation";

export default async function BusinessIndexPage({ params }: { params: Promise<{ businessId: string }> }) {
  const { businessId } = await params;
  redirect(`/tools/whatsapp/b/${encodeURIComponent(businessId)}/overview` as Route);
}
