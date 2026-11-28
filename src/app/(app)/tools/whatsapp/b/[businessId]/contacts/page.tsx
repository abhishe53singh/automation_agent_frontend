import { ComingSoonPanel } from "@/modules/whatsapp/components/ComingSoonPanel";

export default function Page() {
  return (
    <ComingSoonPanel
      title="Contacts"
      phase={10}
      description="Customers who messaged this business, with tags, notes and consent."
      points={[
        "VIP and always-human flags",
        "Import and export",
      ]}
    />
  );
}
