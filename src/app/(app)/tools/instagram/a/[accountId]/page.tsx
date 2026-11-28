import { redirect } from "next/navigation";

export default async function InstagramAccountIndex({ params }: { params: Promise<{ accountId: string }> }) {
  const { accountId } = await params;
  redirect(`/tools/instagram/a/${accountId}/settings`);
}
