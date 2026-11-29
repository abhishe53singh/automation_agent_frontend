import { ReactNode } from "react";
import { CampaignHeader } from "@/modules/email/components/CampaignHeader";

interface CampaignLayoutProps {
  children: ReactNode;
  params: Promise<{ id: string }>;
}

export default async function CampaignLayout({
  children,
  params,
}: CampaignLayoutProps) {
  const { id } = await params;

  return (
    <div className="flex flex-col">
      {/* One bar: Back, campaign name (Overview), tabs, actions + AI model. */}
      <CampaignHeader id={id} />
      <div className="flex-1 p-6">{children}</div>
    </div>
  );
}
