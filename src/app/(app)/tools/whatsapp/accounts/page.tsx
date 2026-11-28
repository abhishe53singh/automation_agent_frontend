import { ComingSoonPanel } from "@/modules/whatsapp/components/ComingSoonPanel";

export default function Page() {
  return (
    <ComingSoonPanel
      title="WhatsApp Accounts"
      phase={2}
      description="Connect each WhatsApp Business Account once; its numbers are discovered automatically and you assign them to businesses."
      points={[
        "Connect account wizard with a webhook URL per account",
        "Discover, register and assign numbers",
        "Quality rating, messaging tier and connection health",
      ]}
    />
  );
}
